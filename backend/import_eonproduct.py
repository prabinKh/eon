"""
Import all product JSON files from `d:\\all code file\\Eon\\eonproduct` into the
Django database (`Brand`, `Category`, `Product`) and download/localize their
product images and datasheet documents.

Usage:
    python import_eonproduct.py
"""

import glob
import json
import os
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from decimal import Decimal
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "fixitall_backend.settings")

import django

django.setup()

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.utils.text import slugify

from company.models import Company
from efrontend.media_utils import get_filename_for_url
from efrontend.models import Brand, Category, Product

DEFAULT_BUNDLED_DIR = BASE_DIR / "all_page_data_json" / "eonproduct"
DEFAULT_EXTERNAL_DIR = Path(r"d:\all code file\Eon\eonproduct")
SOURCE_DIR = DEFAULT_BUNDLED_DIR if DEFAULT_BUNDLED_DIR.exists() else DEFAULT_EXTERNAL_DIR

SSL_CTX = ssl.create_default_context()
SSL_CTX.check_hostname = False
SSL_CTX.verify_mode = ssl.CERT_NONE

BASE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "*/*",
}

BRAND_CONFIGS = {
    "ant esports": ("Ant Esports", "ant-esports", "/brands/ant-esports.png", Decimal("1899.00")),
    "bestor": ("Bestor", "bestor", "/brands/bestor.svg", Decimal("999.00")),
    "cp plus": ("CP Plus", "cp-plus", "/brands/cp-plus.png", Decimal("3200.00")),
    "dahua": ("Dahua", "dahua", "/brands/dahua.svg", Decimal("19500.00")),
    "intex": ("Intex", "intex", "/brands/intex.svg", Decimal("1499.00")),
    "acer": ("Acer", "acer", "/brands/acer.svg", Decimal("65000.00")),
    "hp": ("HP", "hp", "", Decimal("62000.00")),
    "lenovo": ("Lenovo", "lenovo", "/brands/lenovo.svg", Decimal("58000.00")),
    "posiflex": ("Posiflex", "posiflex", "", Decimal("32000.00")),
    "sunson iot": ("Sunson IoT", "sunson-iot", "", Decimal("18500.00")),
}

DAHUA_SERIES_SLUGS = {
    "accessories": "Accessories",
    "optical-series": "Optical Series",
    "thermal-series": "Thermal Series",
    "special-series": "Special Series",
    "wireless-series": "Wireless Series",
    "wizmind-series": "WizMind Series",
    "wizsense-series": "WizSense Series",
    "x-spans-series": "X-Spans Series",
    "ip-storage": "IP Storage",
    "intelligent-video-device": "Intelligent Video Device",
    "intelligent-video-server": "Intelligent Video Server",
    "intelligent-video-surveillance-server": "Intelligent Video Surveillance Server",
    "wizmind-4-series": "WizMind 4 Series",
    "wizmind-5-series": "WizMind 5 Series",
    "ir-series": "WizMind 7 Series",
    "wizmind-7-series": "WizMind 7 Series",
    "wizmind-8-series": "WizMind 8 Series",
    "wizmind-panoramic-series": "WizMind Panoramic Series",
    "wizsense-2-series": "WizSense 2 Series",
    "wizsense-3-series": "WizSense 3 Series",
    "lite-series": "Lite Series",
    "wifi-kit": "WIFI KIT",
    "hac-pt-series": "HAC PT Series",
    "ip-pt-1-series": "IP PT 1 Series",
    "ip-pt-2-series": "IP PT 2 Series",
    "ip-pt-3-series": "IP PT 3 Series",
}

MEDIA_ROOT = Path(settings.MEDIA_ROOT)
IMAGES_DIR = MEDIA_ROOT / "products" / "images"
DOCS_DIR = MEDIA_ROOT / "products" / "documents"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)
DOCS_DIR.mkdir(parents=True, exist_ok=True)


def normalize_url(url: str | None) -> str:
    if not url or not isinstance(url, str):
        return ""
    u = url.strip().replace("\\", "/")
    if u.startswith("//"):
        u = "https:" + u
    return u


def build_headers(url: str) -> dict:
    headers = dict(BASE_HEADERS)
    low = url.lower()
    if "dahuasecurity.com" in low:
        headers["Referer"] = "https://www.dahuasecurity.com/"
    elif "cpplusworld.com" in low:
        headers["Referer"] = "https://cpplusworld.com/"
    elif "lenovo.com" in low:
        headers["Referer"] = "https://psref.lenovo.com/"
    return headers


def download_single_url(url: str, is_image: bool = True) -> tuple[str, bool]:
    trimmed = normalize_url(url)
    if not (trimmed.startswith("http://") or trimmed.startswith("https://")):
        return trimmed, False

    target_dir = IMAGES_DIR if is_image else DOCS_DIR
    filename = get_filename_for_url(trimmed, is_image=is_image)
    dest_path = target_dir / filename
    if dest_path.exists() and dest_path.stat().st_size > 0:
        return trimmed, True

    tmp_path = target_dir / f"{filename}.tmp"
    safe_url = urllib.parse.quote(trimmed, safe=":/?&=%#+-_.~") if " " in trimmed else trimmed
    req = urllib.request.Request(safe_url, headers=build_headers(trimmed))

    for attempt in range(2):
        try:
            with urllib.request.urlopen(req, context=SSL_CTX, timeout=15) as resp:
                if resp.status == 200:
                    with open(tmp_path, "wb") as f:
                        while True:
                            chunk = resp.read(65536)
                            if not chunk:
                                break
                            f.write(chunk)
                    if tmp_path.exists() and tmp_path.stat().st_size > 0:
                        if dest_path.exists():
                            dest_path.unlink()
                        tmp_path.rename(dest_path)
                        return trimmed, True
        except Exception:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            time.sleep(0.2 * (attempt + 1))
    return trimmed, False


def resolve_local_or_url(url: str, is_image: bool = True) -> str:
    trimmed = normalize_url(url)
    if not trimmed:
        return ""
    if not (trimmed.startswith("http://") or trimmed.startswith("https://")):
        return trimmed
    target_dir = IMAGES_DIR if is_image else DOCS_DIR
    sub = "images" if is_image else "documents"
    filename = get_filename_for_url(trimmed, is_image=is_image)
    dest_path = target_dir / filename
    if dest_path.exists() and dest_path.stat().st_size > 0:
        return f"/media/products/{sub}/{filename}"
    return trimmed


def clean_breadcrumb(h: dict, brand_name: str, model: str, title: str) -> list[str]:
    if brand_name.lower() == "dahua" and h.get("series_url"):
        cat = (h.get("category") or "Network Products").strip()
        subcat = (h.get("subcategory") or "").strip()
        series_url = (h.get("series_url") or "").rstrip("/")
        series_slug = series_url.split("/")[-1] if series_url else ""
        series = DAHUA_SERIES_SLUGS.get(series_slug) or (h.get("series") or "").strip()
        tab = (h.get("tab_title") or "").strip()
        chain = [cat]
        if subcat and subcat.lower() != cat.lower():
            chain.append(subcat)
        if series and series.lower() != chain[-1].lower() and series.lower() not in ("view all", "blank"):
            chain.append(series)
        if tab and tab.lower() != chain[-1].lower() and tab.lower() not in ("view all", "blank"):
            chain.append(tab)
        return chain

    raw_crumbs = h.get("breadcrumbs") or []
    skip_tokens = {
        "home",
        "products",
        brand_name.lower(),
        f"{brand_name.lower()} products",
        model.lower(),
        title.lower(),
    }
    cleaned = []
    for c in raw_crumbs:
        if not isinstance(c, str):
            continue
        c_str = c.strip()
        if not c_str or c_str.lower() in skip_tokens or c_str.lower() == "blank":
            continue
        if c_str not in cleaned:
            cleaned.append(c_str)

    if cleaned:
        return cleaned[:4]

    cat = (h.get("category") or "General Hardware").strip()
    subcat = (h.get("subcategory") or "").strip()
    series = (h.get("series") or "").strip()
    chain = [cat]
    if subcat and subcat.lower() not in (cat.lower(), "blank"):
        chain.append(subcat)
    if series and series.lower() not in (chain[-1].lower(), "blank", "view all"):
        chain.append(series)
    return chain or ["General Hardware"]


def clean_overview(text: str) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"^(Compare\s+)?(Favourite\s+)?", "", text.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*Sales\s+Enquiry.*$", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*Datasheet.*$", "", cleaned, flags=re.IGNORECASE)
    return cleaned.strip()


def extract_bullets(text: str) -> list[str]:
    bullets = []
    if "•" in text:
        for p in text.split("•")[1:]:
            b = re.sub(r"\s*Sales\s+Enquiry.*$", "", p.strip(), flags=re.IGNORECASE)
            b = re.sub(r"\s+", " ", b).strip()
            if b and len(b) > 4:
                bullets.append(b)
    if not bullets and text:
        for line in text.split("\n"):
            line = line.strip()
            if line.startswith("-") or line.startswith("*"):
                cleaned_b = re.sub(r"^[-*]\s*", "", line).strip()
                if cleaned_b:
                    bullets.append(cleaned_b)
    return bullets


def extract_specs(raw_specs) -> dict:
    specs_dict = {}
    if isinstance(raw_specs, dict):
        for k, v in raw_specs.items():
            if isinstance(v, dict):
                for subk, subv in v.items():
                    if subv and isinstance(subv, (str, int, float)):
                        specs_dict[f"{k} - {subk}"] = str(subv).strip()
            elif isinstance(v, list):
                joined = ", ".join(str(x) for x in v if x)
                if joined:
                    specs_dict[str(k).strip()] = joined
            elif v and isinstance(v, (str, int, float)):
                specs_dict[str(k).strip()] = str(v).strip()
    elif isinstance(raw_specs, list):
        for item in raw_specs:
            if isinstance(item, dict):
                k = item.get("name") or item.get("key") or item.get("label")
                v = item.get("value") or item.get("val")
                if k and v:
                    specs_dict[str(k).strip()] = str(v).strip()
    return specs_dict


def parse_price(data: dict, brand_name: str, chain: list[str], default_price: Decimal):
    card = data.get("card_info", {})
    card_price = card.get("price")
    if isinstance(card_price, dict):
        amt = card_price.get("amount")
        orig = card_price.get("original_price")
        if amt:
            try:
                price_val = Decimal(str(amt))
                orig_val = Decimal(str(orig)) if orig else (price_val * Decimal("1.25")).quantize(Decimal("1.00"))
                disc = int(round(float(card_price.get("discount_percentage") or 15)))
                return price_val, orig_val, disc
            except Exception:
                pass
    elif isinstance(card_price, (int, float, str)) and str(card_price).strip():
        try:
            clean_num = re.sub(r"[^\d.]", "", str(card_price))
            if clean_num:
                p = Decimal(clean_num)
                orig_p = (p * Decimal("1.25")).quantize(Decimal("1.00"))
                return p, orig_p, 20
        except Exception:
            pass

    detail = data.get("detail", {})
    specs = detail.get("specifications", {})
    if isinstance(specs, dict):
        for _, kv in specs.items():
            if isinstance(kv, dict):
                offer_str = kv.get("Offer Price (INR)") or kv.get("offer_price") or kv.get("Sale Price")
                mrp_str = kv.get("MRP (INR)") or kv.get("mrp") or kv.get("Regular Price")
                if offer_str:
                    try:
                        clean_num = re.sub(r"[^\d.]", "", str(offer_str))
                        if clean_num:
                            p = Decimal(clean_num)
                            clean_mrp = re.sub(r"[^\d.]", "", str(mrp_str or ""))
                            orig_p = Decimal(clean_mrp) if clean_mrp else (p * Decimal("1.30")).quantize(Decimal("1.00"))
                            disc = int(round(float((orig_p - p) / orig_p * 100))) if orig_p > p else 10
                            return p, orig_p, disc
                    except Exception:
                        pass

    model = (detail.get("model") or "").lower()
    title = (detail.get("title") or "").lower()
    chain_str = " ".join(chain).lower()

    if brand_name == "CP Plus":
        if "camera" in title or "cam" in title or "cp-unc" in model or "cp-e" in model:
            if "4k" in title or "8mp" in title:
                p = Decimal("8500.00")
            elif "5mp" in title:
                p = Decimal("4200.00")
            elif "wifi" in title or "wireless" in title or "pt" in title:
                p = Decimal("2499.00")
            else:
                p = Decimal("1950.00")
        elif "nvr" in title or "dvr" in title or "cp-unr" in model or "cp-uvr" in model:
            if "32" in model or "64" in model:
                p = Decimal("35000.00")
            elif "16" in model:
                p = Decimal("18500.00")
            elif "8" in model:
                p = Decimal("9500.00")
            else:
                p = Decimal("5500.00")
        elif "switch" in title or "poe" in title:
            p = Decimal("3800.00")
        elif "rack" in title:
            p = Decimal("2400.00")
        else:
            p = Decimal("1650.00")
    elif brand_name == "Dahua":
        title_str = f"{title} {model}"
        if "ssd" in title_str or "ddr" in title_str or "usb" in title_str or "tf" in title_str or "ehdd" in title_str:
            if "2tb" in title_str or "2t" in model:
                p = Decimal("16500.00")
            elif "1tb" in title_str or "1t" in model:
                p = Decimal("8900.00")
            elif "512" in title_str:
                p = Decimal("5200.00")
            elif "256" in title_str:
                p = Decimal("3100.00")
            else:
                p = Decimal("1800.00")
        elif "evs" in title_str or "ip storage" in chain_str:
            p = Decimal("220000.00")
        elif "ivss" in title_str or "server" in title_str:
            p = Decimal("145000.00")
        elif "ptz" in chain_str or "x-spans" in chain_str:
            p = Decimal("85000.00")
        elif "nvr" in title_str or "xvr" in title_str or "recorders" in chain_str:
            if "32" in title_str or "64" in title_str:
                p = Decimal("58000.00")
            elif "16" in title_str:
                p = Decimal("38000.00")
            else:
                p = Decimal("14500.00")
        elif "switch" in title_str or "pfs" in model or "cs4" in model:
            p = Decimal("6500.00")
        elif "wizmind" in chain_str:
            p = Decimal("48000.00") if ("8mp" in title_str or "4k" in title_str) else Decimal("36000.00")
        elif "wizsense" in chain_str:
            p = Decimal("32000.00") if ("8mp" in title_str or "4k" in title_str) else Decimal("12500.00")
        elif "accessories" in chain_str:
            p = Decimal("3500.00")
        else:
            p = Decimal("9500.00")
    else:
        p = default_price

    orig_p = (p * Decimal("1.25")).quantize(Decimal("1.00"))
    return p, orig_p, 20


def parse_downloads(raw_downloads) -> tuple[str | None, list[dict]]:
    downloads = []
    datasheet_url = None
    from efrontend.documents import guess_document_type, keep_one_datasheet
    if isinstance(raw_downloads, list):
        for item in raw_downloads:
            if isinstance(item, dict):
                title = (item.get("title") or item.get("name") or "Document").strip()
                url = normalize_url(item.get("url") or item.get("download_url") or "")
                file_type = item.get("type") or guess_document_type(title, url)
                size = item.get("size") or ""
                if url:
                    downloads.append({"name": title, "url": url, "type": file_type, "size": size})
                    if ("datasheet" in title.lower() or "datasheet" in url.lower()) and not datasheet_url:
                        datasheet_url = url
            elif isinstance(item, str) and normalize_url(item).startswith("http"):
                u = normalize_url(item)
                downloads.append({"name": "Datasheet", "url": u, "type": "Datasheet"})
                if not datasheet_url:
                    datasheet_url = u
    if not datasheet_url and downloads:
        datasheet_url = downloads[0]["url"]
    return datasheet_url, keep_one_datasheet(downloads)


def run_import(
    source_dir: Path | None = None,
    download_media: bool = True,
    only_missing: bool = False,
):
    target_dir = Path(source_dir) if source_dir else SOURCE_DIR
    files = sorted(glob.glob(str(target_dir / "*.json")))
    print(f"Found {len(files)} JSON files in '{target_dir}'.")

    company = Company.objects.filter(id=1).first() or Company.objects.first()
    if not company:
        raise RuntimeError("No Company record found in database.")
    print(f"Target company: id={company.id}, name='{company.name}'")

    parsed_entries = []
    all_image_urls = set()
    all_doc_urls = set()

    for fpath in files:
        with open(fpath, "r", encoding="utf-8") as f:
            data = json.load(f)
        parsed_entries.append((fpath, data))

        if download_media:
            c_img = normalize_url(data.get("card_info", {}).get("card_image"))
            if c_img.startswith("http"):
                all_image_urls.add(c_img)

            det = data.get("detail", {})
            for g in det.get("gallery_images") or []:
                u = normalize_url(g.get("url") if isinstance(g, dict) else g)
                if u.startswith("http"):
                    all_image_urls.add(u)

            for dl in det.get("downloads") or []:
                u = normalize_url(dl.get("url") if isinstance(dl, dict) else dl)
                if u.startswith("http") and not u.endswith("/downloads") and not u.endswith("/warranty-policy"):
                    all_doc_urls.add(u)

    if download_media and (all_image_urls or all_doc_urls):
        print(f"Unique images: {len(all_image_urls)}, unique downloadable docs: {len(all_doc_urls)}")
        img_ok = 0
        doc_ok = 0
        with ThreadPoolExecutor(max_workers=24) as executor:
            img_futures = [executor.submit(download_single_url, u, True) for u in all_image_urls]
            doc_futures = [executor.submit(download_single_url, u, False) for u in all_doc_urls]
            for fut in as_completed(img_futures):
                _, ok = fut.result()
                if ok:
                    img_ok += 1
            for fut in as_completed(doc_futures):
                _, ok = fut.result()
                if ok:
                    doc_ok += 1
        print(f"Images available locally: {img_ok}/{len(all_image_urls)}")
        print(f"Documents available locally: {doc_ok}/{len(all_doc_urls)}")

    category_cache = {}
    for cat in Category.objects.filter(company=company):
        category_cache[(cat.parent_id, cat.name.lower())] = cat

    def get_or_create_category(parent, name: str, order: int, brand_obj: Brand, brand_name: str) -> Category:
        key = (parent.id if parent else None, name.lower())
        if key in category_cache:
            cat = category_cache[key]
            updated = False
            if not cat.is_active:
                cat.is_active = True
                updated = True
            bl = list(cat.brand_list or [])
            if brand_name not in bl:
                bl.append(brand_name)
                cat.brand_list = bl
                updated = True
            if updated:
                cat.save()
            brand_obj.categories.add(cat)
            return cat

        base_slug = slugify(name) or "category"
        if parent:
            base_slug = f"{parent.slug}-{base_slug}"
        base_slug = base_slug[:200]

        slug = base_slug
        counter = 2
        while Category.objects.filter(company=company, slug=slug).exists():
            existing = Category.objects.filter(company=company, slug=slug).first()
            if existing and existing.parent_id == (parent.id if parent else None) and existing.name.lower() == name.lower():
                category_cache[key] = existing
                brand_obj.categories.add(existing)
                return existing
            slug = f"{base_slug[:190]}-{counter}"
            counter += 1

        cat = Category.objects.create(
            company=company,
            parent=parent,
            name=name,
            slug=slug,
            order=order,
            is_active=True,
            brand_list=[brand_name],
        )
        brand_obj.categories.add(cat)
        category_cache[key] = cat
        return cat

    brand_cache = {b.slug: b for b in Brand.objects.filter(company=company)}

    def get_brand_obj(raw_brand: str) -> tuple[Brand, str, Decimal]:
        key = (raw_brand or "Generic").strip().lower()
        if key in BRAND_CONFIGS:
            b_name, b_slug, b_logo, default_price = BRAND_CONFIGS[key]
        else:
            b_name = (raw_brand or "Generic").strip()
            b_slug = slugify(b_name) or "generic"
            b_logo = ""
            default_price = Decimal("1499.00")

        if b_slug in brand_cache:
            b_obj = brand_cache[b_slug]
            changed = False
            if b_obj.name != b_name:
                b_obj.name = b_name
                changed = True
            if not b_obj.logo and b_logo:
                b_obj.logo = b_logo
                changed = True
            if changed:
                b_obj.save()
            return b_obj, b_name, default_price

        brand_obj, _ = Brand.objects.get_or_create(
            company=company,
            slug=b_slug,
            defaults={"name": b_name, "logo": b_logo or None, "is_active": True},
        )
        brand_cache[b_slug] = brand_obj
        return brand_obj, b_name, default_price

    used_slugs = set(Product.objects.filter(company=company).values_list("slug", flat=True))
    products_to_create = []
    brand_counts = {}

    for i, (file_path, data) in enumerate(parsed_entries):
        card = data.get("card_info", {})
        detail = data.get("detail", {})
        h = data.get("hierarchy", {})

        brand_obj, b_name, default_price = get_brand_obj(detail.get("brand"))
        brand_counts[b_name] = brand_counts.get(b_name, 0) + 1

        model = (detail.get("model") or card.get("product_name") or Path(file_path).stem).strip()
        title = (detail.get("title") or card.get("product_title") or model).strip()

        chain = clean_breadcrumb(h, b_name, model, title)
        parent_node = None
        for depth, node_name in enumerate(chain):
            parent_node = get_or_create_category(parent_node, node_name, depth, brand_obj, b_name)

        leaf_category = parent_node
        subcategory_name = chain[1] if len(chain) > 1 else chain[0]

        if model.lower() in title.lower():
            display_name = title
        else:
            display_name = f"{model} - {title}"
        display_name = display_name[:250]

        base_slug = slugify(f"{brand_obj.slug}-{model}")[:190] or slugify(f"{brand_obj.slug}-{Path(file_path).stem}")[:190]
        if only_missing and base_slug in used_slugs:
            continue
        prod_slug = base_slug
        counter = 2
        while prod_slug in used_slugs:
            prod_slug = f"{base_slug[:180]}-{counter}"
            counter += 1
        used_slugs.add(prod_slug)

        card_img = normalize_url(card.get("card_image"))
        gallery_raw = detail.get("gallery_images") or []
        gallery = []
        seen_urls = set()
        for g in gallery_raw:
            u = normalize_url(g.get("url") if isinstance(g, dict) else g)
            if u and u not in seen_urls:
                gallery.append(u)
                seen_urls.add(u)
        if not gallery and card_img:
            gallery = [card_img]
        primary_img = card_img or (gallery[0] if gallery else "")

        loc_primary = resolve_local_or_url(primary_img, is_image=True)
        loc_gallery = [resolve_local_or_url(u, is_image=True) for u in gallery]
        if loc_primary and loc_primary not in loc_gallery:
            loc_gallery.insert(0, loc_primary)

        datasheet_url, downloads = parse_downloads(detail.get("downloads") or [])
        loc_datasheet = resolve_local_or_url(datasheet_url, is_image=False) if datasheet_url else ""
        loc_downloads = []
        for d in downloads:
            d_copy = dict(d)
            if d_copy.get("url"):
                u = d_copy["url"]
                if not u.endswith("/downloads") and not u.endswith("/warranty-policy"):
                    d_copy["url"] = resolve_local_or_url(u, is_image=False)
            loc_downloads.append(d_copy)

        ov = detail.get("overview") or ""
        desc = clean_overview(ov) or display_name
        bullets = extract_bullets(ov)
        detailed_specs = extract_specs(detail.get("specifications") or {})

        features = detail.get("features") or []
        if isinstance(features, list):
            for f_item in features:
                if isinstance(f_item, str) and f_item.strip() and f_item.strip() not in bullets:
                    bullets.append(f_item.strip())

        specs = []
        for b in bullets[:6]:
            specs.append(b)
        for k, v in list(detailed_specs.items())[:8]:
            s_str = f"{k}: {v}"
            if s_str not in specs:
                specs.append(s_str)
        if not specs:
            specs = [f"Brand: {b_name}", f"Category: {chain[-1]}"]

        price, orig_price, discount = parse_price(data, b_name, chain, default_price)

        products_to_create.append(
            Product(
                company=company,
                name=display_name,
                slug=prod_slug,
                category=leaf_category,
                brand=brand_obj,
                brand_name=b_name,
                type=subcategory_name[:100],
                description=desc,
                details=ov,
                specs=specs,
                detailed_specs=detailed_specs,
                key_specifications=bullets[:8],
                features=features,
                price=price,
                original_price=orig_price,
                discount=discount,
                image=loc_primary,
                gallery=loc_gallery,
                datasheet_url=loc_datasheet,
                downloads=loc_downloads,
                stock=40 + (i % 35),
                in_stock=True,
                is_active=True,
                is_new=bool(card.get("is_new", False)),
            )
        )

    if products_to_create:
        with transaction.atomic():
            Product.objects.bulk_create(products_to_create, batch_size=200)

    cache.clear()
    print(f"Inserted {len(products_to_create)} products: {brand_counts}")
    print(f"Total Products in DB for company {company.id}: {Product.objects.filter(company=company).count()}")
    print(f"Total Brands in DB: {Brand.objects.filter(company=company).count()} | Categories: {Category.objects.filter(company=company).count()}")
    return len(products_to_create)


if __name__ == "__main__":
    run_import()
