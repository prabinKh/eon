"""
Product search backed by Typesense (https://typesense.org/docs/).

Typesense is optional. It is used when TYPESENSE_API_KEY is set and the server
answers; otherwise every function here falls back to a plain database search,
so the storefront keeps working when the search server is down or not installed.

Settings (environment variables):
    TYPESENSE_API_KEY     admin key of the Typesense server (empty = disabled)
    TYPESENSE_HOST        default "localhost" ("typesense" inside docker compose)
    TYPESENSE_PORT        default 8108
    TYPESENSE_PROTOCOL    default "http"
    TYPESENSE_COLLECTION  default "products"
"""
from __future__ import annotations

import json
import logging
import os
import re

import requests
from django.db.models import Case, IntegerField, Q, Value, When

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 2.0
# Characters inside model numbers like "DH-IPC-HFW2431S" or "WD40PURZ/4TB".
# Indexed as separators so each part of a model number can be searched,
# while the whole model number still matches as a phrase.
TOKEN_SEPARATORS = ["-", "/", "_", ".", "+"]


def _config():
    return {
        "api_key": os.getenv("TYPESENSE_API_KEY", "").strip(),
        "host": os.getenv("TYPESENSE_HOST", "localhost").strip(),
        "port": os.getenv("TYPESENSE_PORT", "8108").strip(),
        "protocol": os.getenv("TYPESENSE_PROTOCOL", "http").strip(),
        "collection": os.getenv("TYPESENSE_COLLECTION", "products").strip() or "products",
    }


def is_enabled() -> bool:
    return bool(_config()["api_key"])


def _url(path: str) -> str:
    cfg = _config()
    return f"{cfg['protocol']}://{cfg['host']}:{cfg['port']}{path}"


def _headers(content_type: str = "application/json"):
    return {"X-TYPESENSE-API-KEY": _config()["api_key"], "Content-Type": content_type}


def collection_name() -> str:
    return _config()["collection"]


COLLECTION_SCHEMA_FIELDS = [
    {"name": "company_id", "type": "string", "facet": True},
    {"name": "name", "type": "string"},
    {"name": "slug", "type": "string", "index": False, "optional": True},
    {"name": "brand", "type": "string", "facet": True, "optional": True},
    {"name": "category", "type": "string", "facet": True, "optional": True},
    {"name": "type", "type": "string", "optional": True},
    {"name": "specs", "type": "string[]", "optional": True},
    {"name": "image", "type": "string", "index": False, "optional": True},
    {"name": "price", "type": "float"},
    {"name": "in_stock", "type": "bool"},
    {"name": "visible", "type": "bool"},
    {"name": "created_at", "type": "int64"},
]


def collection_schema() -> dict:
    return {
        "name": collection_name(),
        "fields": COLLECTION_SCHEMA_FIELDS,
        "default_sorting_field": "created_at",
        "token_separators": TOKEN_SEPARATORS,
    }


# ---------------------------------------------------------------- documents

def _spec_strings(specs) -> list[str]:
    out = []
    for item in specs or []:
        if isinstance(item, str):
            text = item
        elif isinstance(item, dict):
            text = " ".join(str(v) for v in item.values() if v not in (None, ""))
        else:
            text = str(item)
        text = text.strip()
        if text:
            out.append(text[:300])
    return out[:40]


def product_document(product) -> dict:
    brand = product.brand.name if product.brand_id and product.brand else (product.brand_name or "")
    category = product.category.name if product.category_id and product.category else ""
    created = product.created_at.timestamp() if product.created_at else 0
    return {
        "id": str(product.id),
        "company_id": str(product.company_id),
        "name": product.name or "",
        "slug": product.slug or "",
        "brand": brand,
        "category": category,
        "type": product.type or "",
        "specs": _spec_strings(product.specs),
        "image": product.image or "",
        "price": float(product.price or 0),
        "in_stock": bool(product.in_stock),
        "visible": bool(product.is_active and not product.is_end_stock),
        "created_at": int(created),
    }


# ---------------------------------------------------------------- index writes

def ensure_collection(recreate: bool = False) -> None:
    """Create the collection if it does not exist (drop it first with recreate)."""
    name = collection_name()
    if recreate:
        requests.delete(_url(f"/collections/{name}"), headers=_headers(), timeout=TIMEOUT_SECONDS)
    resp = requests.get(_url(f"/collections/{name}"), headers=_headers(), timeout=TIMEOUT_SECONDS)
    if resp.status_code == 200:
        return
    resp = requests.post(_url("/collections"), headers=_headers(), data=json.dumps(collection_schema()),
                         timeout=TIMEOUT_SECONDS)
    if resp.status_code not in (200, 201, 409):
        raise RuntimeError(f"Typesense collection create failed: {resp.status_code} {resp.text[:300]}")


def import_documents(documents: list[dict], batch_size: int = 500) -> dict:
    """Upsert documents in batches. Returns counts of imported and failed rows."""
    ok = failed = 0
    for start in range(0, len(documents), batch_size):
        chunk = documents[start:start + batch_size]
        body = "\n".join(json.dumps(doc) for doc in chunk)
        resp = requests.post(
            _url(f"/collections/{collection_name()}/documents/import?action=upsert"),
            headers=_headers("text/plain"), data=body.encode("utf-8"), timeout=60,
        )
        if resp.status_code != 200:
            raise RuntimeError(f"Typesense import failed: {resp.status_code} {resp.text[:300]}")
        for line in resp.text.splitlines():
            try:
                if json.loads(line).get("success"):
                    ok += 1
                else:
                    failed += 1
            except ValueError:
                failed += 1
    return {"imported": ok, "failed": failed}


def index_products(products) -> None:
    """Best effort upsert, used by signals. Never raises."""
    if not is_enabled():
        return
    try:
        docs = [product_document(p) for p in products]
        if docs:
            ensure_collection()
            import_documents(docs)
    except Exception as exc:  # search must never break saving a product
        logger.warning("Typesense index update skipped: %s", exc)


def remove_product(product_id) -> None:
    if not is_enabled():
        return
    try:
        requests.delete(_url(f"/collections/{collection_name()}/documents/{product_id}"),
                        headers=_headers(), timeout=TIMEOUT_SECONDS)
    except Exception as exc:
        logger.warning("Typesense delete skipped: %s", exc)


def sync_all(recreate: bool = False) -> dict:
    """Rebuild the whole index from the database (management command)."""
    from .models import Product

    ensure_collection(recreate=recreate)
    qs = Product.objects.select_related("brand", "category").only(
        "id", "company_id", "name", "slug", "brand__name", "brand_name", "category__name", "type",
        "specs", "image", "price", "in_stock", "is_active", "is_end_stock", "created_at",
    )
    docs = [product_document(p) for p in qs.iterator(chunk_size=500)]
    result = import_documents(docs)
    result["total"] = len(docs)
    return result


# ---------------------------------------------------------------- search

def _clean_query(q: str) -> str:
    return re.sub(r"\s+", " ", (q or "").strip())[:120]


def _result(doc: dict, highlight: str | None = None) -> dict:
    return {
        "id": doc["id"],
        "name": doc.get("name", ""),
        "slug": doc.get("slug", ""),
        "brand": doc.get("brand", ""),
        "category": doc.get("category", ""),
        "price": doc.get("price", 0),
        "image": doc.get("image", ""),
        "in_stock": doc.get("in_stock", True),
        "highlight": highlight,
    }


def search_typesense(q: str, company_id, limit: int, page: int = 1) -> dict:
    params = {
        "q": q,
        "query_by": "name,brand,type,category,specs",
        "query_by_weights": "8,4,3,2,1",
        "filter_by": f"company_id:=`{company_id}` && visible:=true",
        # Exact search: every word typed must be present (no dropping words),
        # whole-field exact matches rank first, at most one typo on longer words.
        "drop_tokens_threshold": 0,
        "prioritize_exact_match": "true",
        "num_typos": 1,
        "min_len_1typo": 5,
        "typo_tokens_threshold": 1,
        "prefix": "true",
        "per_page": limit,
        "page": page,
        "highlight_fields": "name",
        "highlight_start_tag": "<mark>",
        "highlight_end_tag": "</mark>",
    }
    resp = requests.get(_url(f"/collections/{collection_name()}/documents/search"),
                        headers=_headers(), params=params, timeout=TIMEOUT_SECONDS)
    resp.raise_for_status()
    data = resp.json()
    results = []
    for hit in data.get("hits", []):
        highlight = None
        for h in hit.get("highlights", []):
            if h.get("field") == "name" and h.get("snippet"):
                highlight = h["snippet"]
        results.append(_result(hit["document"], highlight))
    return {"engine": "typesense", "found": data.get("found", len(results)), "results": results,
            "took_ms": data.get("search_time_ms")}


def search_database(q: str, company, limit: int, page: int = 1) -> dict:
    from .models import Product

    qs = Product.objects.filter(company=company, is_active=True).exclude(is_end_stock=True)
    for word in q.split(" "):
        qs = qs.filter(
            Q(name__icontains=word) | Q(brand__name__icontains=word) | Q(brand_name__icontains=word)
            | Q(type__icontains=word) | Q(category__name__icontains=word)
        )
    qs = qs.select_related("brand", "category").annotate(
        rank=Case(
            When(name__iexact=q, then=Value(0)),
            When(name__istartswith=q, then=Value(1)),
            When(name__icontains=q, then=Value(2)),
            default=Value(3), output_field=IntegerField(),
        )
    ).order_by("rank", "name")
    found = qs.count()
    start = (page - 1) * limit
    results = [_result(product_document(p)) for p in qs[start:start + limit]]
    return {"engine": "database", "found": found, "results": results, "took_ms": None}


def search_products(q: str, company, limit: int = 8, page: int = 1) -> dict:
    q = _clean_query(q)
    if not q or not company:
        return {"engine": "none", "found": 0, "results": [], "took_ms": None, "query": q}
    if is_enabled():
        try:
            data = search_typesense(q, company.id, limit, page)
            data["query"] = q
            return data
        except Exception as exc:
            logger.warning("Typesense search failed, using database search: %s", exc)
    data = search_database(q, company, limit, page)
    data["query"] = q
    return data
