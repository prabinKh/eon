"""
Replace the site's page content from an uploaded all_page_data_json folder
(Admin -> Services & Corporate Content).

The folder's db_backup files are the source of truth:
  12_homepage_content.json  required: home sections, corporate / services / solutions /
                            service-center pages and cards
  09_store_locations.json   optional: store locations
  03_footer_settings.json   optional: footer settings
  02_companies.json         optional: company address, logo and description
  05_brands.json            optional: brand logos (matched by slug)

Files are matched by name, so the whole folder (or just these files) can be uploaded.
Everything is validated first, the current content is saved to a backup file, and the
delete + insert runs in one transaction: any error leaves the existing content untouched.
"""
import json
from datetime import datetime
from pathlib import Path

from django.conf import settings
from django.core import serializers
from django.db import transaction

from company.models import Company, FooterSettings

from .models import Brand, HomePageContent, StoreLocation

FILES = {
    "12_homepage_content.json": "efrontend.homepagecontent",
    "09_store_locations.json": "efrontend.storelocation",
    "03_footer_settings.json": "company.footersettings",
    "02_companies.json": "company.company",
    "05_brands.json": "efrontend.brand",
}
REQUIRED = "12_homepage_content.json"
SKIP_FIELDS = {"created_at", "updated_at"}
MAX_BACKUPS = 20


class ContentImportError(ValueError):
    pass


def backup_dir() -> Path:
    root = Path(getattr(settings, "PRIVATE_MEDIA_ROOT", Path(settings.BASE_DIR) / "private_media"))
    path = root / "content_backups"
    path.mkdir(parents=True, exist_ok=True)
    return path


def parse_files(uploaded):
    """{file name: bytes} -> ({known file: rows}, [ignored names]). Raises ContentImportError."""
    data, ignored, errors = {}, [], []
    for name, raw in uploaded.items():
        base = Path(name.replace("\\", "/")).name
        if base not in FILES:
            ignored.append(name)
            continue
        try:
            rows = json.loads(raw.decode("utf-8-sig"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            errors.append(f"{base}: not valid JSON ({exc})")
            continue
        if not isinstance(rows, list) or not all(isinstance(r, dict) and isinstance(r.get("fields"), dict) for r in rows):
            errors.append(f"{base}: expected a list of records with \"fields\"")
            continue
        wrong = {r.get("model") for r in rows} - {FILES[base]}
        if wrong:
            errors.append(f"{base}: contains {', '.join(sorted(map(str, wrong)))} records, expected {FILES[base]}")
            continue
        data[base] = rows
    if REQUIRED not in data and not errors:
        errors.append(f"{REQUIRED} was not found in the upload (look in the folder's db_backup/ directory)")
    if REQUIRED in data:
        home = data[REQUIRED]
        if len(home) != 1:
            errors.append(f"{REQUIRED}: expected exactly 1 record, found {len(home)}")
        elif not isinstance(home[0]["fields"].get("corporate_nav_pages"), list):
            errors.append(f"{REQUIRED}: corporate_nav_pages is missing, the file looks incomplete")
    models_by_label = {"efrontend.homepagecontent": HomePageContent, "efrontend.storelocation": StoreLocation,
                       "company.footersettings": FooterSettings, "company.company": Company, "efrontend.brand": Brand}
    for base, rows in data.items():
        model = models_by_label[FILES[base]]
        for row in rows:
            for field, value in row["fields"].items():
                try:
                    max_length = getattr(model._meta.get_field(field), "max_length", None)
                except Exception:
                    continue
                if max_length and isinstance(value, str) and len(value) > max_length:
                    errors.append(f"{base}: {field} is {len(value)} characters, the limit is {max_length}")
    if "03_footer_settings.json" in data and len(data["03_footer_settings.json"]) != 1:
        errors.append("03_footer_settings.json: expected exactly 1 record")
    if errors:
        raise ContentImportError("; ".join(errors))
    return data, ignored


def _values(model, fields, company):
    names = {f.name: f for f in model._meta.concrete_fields}
    out = {}
    for name, value in fields.items():
        if name in SKIP_FIELDS or name not in names:
            continue
        if name == "company":
            out["company"] = company
        elif names[name].is_relation:
            continue
        else:
            out[name] = value
    return out


def _write_backup(company):
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    snapshot = {
        "12_homepage_content.json": json.loads(serializers.serialize("json", HomePageContent.objects.all())),
        "09_store_locations.json": json.loads(serializers.serialize("json", StoreLocation.objects.all())),
        "03_footer_settings.json": json.loads(serializers.serialize("json", FooterSettings.objects.all())),
        "company": {"address": company.address, "logo": company.logo, "description": company.description},
        "brand_logos": dict(Brand.objects.values_list("slug", "logo")),
    }
    folder = backup_dir()
    path = folder / f"site-content-{stamp}.json"
    path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    for old in sorted(folder.glob("site-content-*.json"))[:-MAX_BACKUPS]:
        old.unlink(missing_ok=True)
    return path.name


def import_site_content(data, company):
    """Delete the current content and insert `data` (from parse_files). Returns a summary dict."""
    backup = _write_backup(company)
    with transaction.atomic():
        HomePageContent.objects.all().delete()
        for row in data[REQUIRED]:
            HomePageContent.objects.create(id=row.get("pk"), **_values(HomePageContent, row["fields"], company))

        stores = data.get("09_store_locations.json")
        if stores is not None:
            StoreLocation.objects.all().delete()
            for row in stores:
                StoreLocation.objects.create(id=row.get("pk"), **_values(StoreLocation, row["fields"], company))

        footer = data.get("03_footer_settings.json")
        if footer is not None:
            FooterSettings.objects.all().delete()
            FooterSettings.objects.create(**_values(FooterSettings, footer[0]["fields"], company))

        companies = data.get("02_companies.json")
        if companies:
            c = companies[0]["fields"]
            Company.objects.filter(pk=company.pk).update(
                **{k: c[k] for k in ("address", "logo", "description") if k in c}
            )

        brands_updated = 0
        for row in data.get("05_brands.json", []):
            logo, slug = row["fields"].get("logo"), row["fields"].get("slug")
            if logo and slug:
                brands_updated += Brand.objects.filter(slug=slug).update(logo=logo)

    try:
        from django.core.cache import cache

        from .content_version import bump

        bump()
        cache.clear()
    except Exception:
        pass  # cached responses expire on their own

    return {"backup": backup, "brands_updated": brands_updated, **content_summary()}


def content_summary():
    """What is live now: page titles and card counts, for the admin page."""
    h = HomePageContent.objects.first()
    if h is None:
        return {"has_content": False}

    def cards(sections):
        return len(sections or [])

    return {
        "has_content": True,
        "updated_at": h.updated_at,
        "about_title": h.about_title,
        "counters": [f"{c.get('value')}{c.get('suffix', '')} {c.get('label', '')}".strip() for c in (h.counters or [])],
        "corporate": [
            {"title": p.get("title"), "url": f"/corporate/{p.get('slug')}" if p.get("slug") != "about-us" else "/about",
             "cards": cards(p.get("detail_sections")) + cards(p.get("posts"))}
            for p in (h.corporate_nav_pages or [])
        ],
        "services": [
            {"title": p.get("title"), "url": f"/services/{p.get('slug')}", "cards": cards(p.get("detail_sections"))}
            for p in (h.services_nav_pages or [])
        ],
        "solutions": [
            {"title": p.get("title"), "url": f"/solutions/{p.get('id')}",
             "cards": cards((p.get("detail_page") or {}).get("detail_sections"))}
            for p in (h.products_items or [])
        ],
        "service_center": [
            {"title": p.get("title"), "url": f"/service-center/{p.get('slug')}",
             "cards": cards((p.get("detail_page") or {}).get("detail_sections"))}
            for p in (h.services_items or [])
        ],
        "store_locations": list(StoreLocation.objects.values_list("name", flat=True)),
    }


def list_backups():
    return sorted((p.name for p in backup_dir().glob("site-content-*.json")), reverse=True)[:MAX_BACKUPS]
