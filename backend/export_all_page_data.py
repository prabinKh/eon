"""
Export all database content organized both by:
  1) URLs & Frontend Pages (`all_page_data_json/pages/...` + `manifest.json`)
  2) Relational Django model backups (`all_page_data_json/db_backup/...`)

Usage:
    python export_all_page_data.py
"""

import json
import os
import re
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "fixitall_backend.settings")

import django

django.setup()

from django.apps import apps
from django.core import serializers
from django.core.serializers.json import DjangoJSONEncoder
from django.utils import timezone

from company.models import Company, FooterSettings
from efrontend.models import (
    Brand,
    Category,
    Collection,
    CompanySolution,
    HeroSetting,
    HomePageContent,
    Product,
    SpecialOffer,
    StoreLocation,
)

OUTPUT_DIR = BASE_DIR / "all_page_data_json"
PAGES_DIR = OUTPUT_DIR / "pages"
CORP_DIR = PAGES_DIR / "corporate"
SERVICES_DIR = PAGES_DIR / "services"
DB_BACKUP_DIR = OUTPUT_DIR / "db_backup"


def slugify_simple(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (value or "").strip().lower()).strip("-") or "page"


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False, cls=DjangoJSONEncoder)


def serialize_qs(qs) -> list[dict]:
    return json.loads(serializers.serialize("json", qs, cls=DjangoJSONEncoder))


def sort_categories_topologically(categories: list[Category]) -> list[Category]:
    """Order categories so every parent precedes its children."""
    by_id = {c.id: c for c in categories}
    ordered: list[Category] = []
    visited: set = set()

    def visit(cat: Category) -> None:
        if cat.id in visited:
            return
        if cat.parent_id and cat.parent_id in by_id:
            visit(by_id[cat.parent_id])
        visited.add(cat.id)
        ordered.append(cat)

    for c in categories:
        visit(c)
    return ordered


def model_to_dict_clean(instance) -> dict:
    data = {}
    for field in instance._meta.concrete_fields:
        val = getattr(instance, field.attname)
        data[field.name if field.attname == field.name else field.attname] = val
    return data


def export_all() -> None:
    for d in (OUTPUT_DIR, PAGES_DIR, CORP_DIR, SERVICES_DIR, DB_BACKUP_DIR):
        d.mkdir(parents=True, exist_ok=True)

    # ------------------------------------------------------------------
    # 1. Relational db_backup/*.json in strict FK dependency order
    # ------------------------------------------------------------------
    MyUser = apps.get_model("account", "MyUser")
    CategoryFeature = apps.get_model("eadmin", "CategoryFeature")
    ServiceCategory = apps.get_model("eadmin", "ServiceCategory")
    ServiceBrand = apps.get_model("eadmin", "ServiceBrand")
    RepairProduct = apps.get_model("eadmin", "RepairProduct")
    RepairProductBrand = apps.get_model("eadmin", "RepairProductBrand")
    RepairCommonIssue = apps.get_model("eadmin", "RepairCommonIssue")
    CompanyGalleryImage = apps.get_model("company", "CompanyGalleryImage")

    ordered_categories = sort_categories_topologically(list(Category.objects.all().order_by("order", "name")))

    backup_specs = [
        ("01_users.json", MyUser.objects.all().order_by("created_at")),
        ("02_companies.json", Company.objects.all().order_by("id")),
        ("03_footer_settings.json", FooterSettings.objects.all().order_by("id")),
        ("04_categories.json", ordered_categories),
        ("05_brands.json", Brand.objects.all().order_by("name")),
        ("06_products.json", Product.objects.all().order_by("-created_at")),
        ("07_collections.json", Collection.objects.all().order_by("name")),
        ("08_hero_settings.json", HeroSetting.objects.all().order_by("order", "id")),
        ("09_store_locations.json", StoreLocation.objects.all().order_by("order", "name")),
        ("10_company_solutions.json", CompanySolution.objects.all().order_by("order", "-created_at")),
        ("11_special_offers.json", SpecialOffer.objects.all().order_by("order", "-created_at")),
        ("12_homepage_content.json", HomePageContent.objects.all()),
        ("13_category_features.json", CategoryFeature.objects.all()),
        ("14_service_categories.json", ServiceCategory.objects.all()),
        ("15_service_brands.json", ServiceBrand.objects.all()),
        ("16_repair_products.json", RepairProduct.objects.all()),
        ("17_repair_product_brands.json", RepairProductBrand.objects.all()),
        ("18_repair_common_issues.json", RepairCommonIssue.objects.all()),
        ("19_company_gallery.json", CompanyGalleryImage.objects.all()),
    ]

    db_counts: dict[str, int] = {}
    for filename, qs_or_list in backup_specs:
        serialized = serialize_qs(qs_or_list)
        write_json(DB_BACKUP_DIR / filename, serialized)
        db_counts[filename] = len(serialized)

    # ------------------------------------------------------------------
    # 2. URL & Page organized JSON files under pages/
    # ------------------------------------------------------------------
    company = Company.objects.first()
    footer = FooterSettings.objects.filter(company=company).first() if company else FooterSettings.objects.first()
    hp = HomePageContent.objects.filter(company=company).first() if company else HomePageContent.objects.first()

    url_routes: list[dict] = []

    # 2a. Home Page ("/")
    hero_rows = list(HeroSetting.objects.filter(company=company).order_by("order")) if company else list(HeroSetting.objects.all())
    home_payload = {
        "url": "/",
        "page": "Home",
        "company": {
            "id": company.id if company else None,
            "name": company.name if company else "",
            "slug": company.slug if company else "",
            "domain_name": company.domain_name if company else "",
            "description": company.description if company else "",
            "logo": company.logo if company else "",
            "email": company.email if company else "",
            "phone": company.phone if company else "",
            "address": company.address if company else "",
            "theme_color": company.theme_color if company else "",
            "theme_color_secondary": company.theme_color_secondary if company else "",
        },
        "hero_slides": serialize_qs(hero_rows),
        "sections": {
            "about": {
                "about_badge": hp.about_badge,
                "about_title": hp.about_title,
                "about_subtitle": hp.about_subtitle,
                "about_description": hp.about_description,
                "about_image": hp.about_image,
                "about_secondary_image": hp.about_secondary_image,
                "about_features": hp.about_features,
                "about_cta_text": hp.about_cta_text,
                "about_cta_link": hp.about_cta_link,
                "about_secondary_cta_text": hp.about_secondary_cta_text,
                "about_secondary_cta_link": hp.about_secondary_cta_link,
            },
            "why_choose_us": {
                "why_badge": hp.why_badge,
                "why_title": hp.why_title,
                "why_subtitle": hp.why_subtitle,
                "why_description": hp.why_description,
                "why_items": hp.why_items,
                "why_assurance_text": hp.why_assurance_text,
                "why_cta_text": hp.why_cta_text,
                "why_cta_link": hp.why_cta_link,
            },
            "legacy_section": hp.legacy_section,
            "counters": hp.counters,
            "services_showcase": {
                "services_badge": hp.services_badge,
                "services_title": hp.services_title,
                "services_description": hp.services_description,
                "services_cta_text": hp.services_cta_text,
                "services_cta_link": hp.services_cta_link,
                "services_items": hp.services_items,
            },
            "products_showcase": {
                "products_badge": hp.products_badge,
                "products_title": hp.products_title,
                "products_description": hp.products_description,
                "products_cta_text": hp.products_cta_text,
                "products_cta_link": hp.products_cta_link,
                "products_items": hp.products_items,
            },
            "catalog_showcase": {
                "catalog_badge": hp.catalog_badge,
                "catalog_title": hp.catalog_title,
                "catalog_description": hp.catalog_description,
                "catalog_cta_text": hp.catalog_cta_text,
                "catalog_cta_link": hp.catalog_cta_link,
            },
        }
        if hp
        else {},
    }
    write_json(PAGES_DIR / "home.json", home_payload)
    url_routes.append({"url": "/", "page": "Home", "file": "pages/home.json"})

    # 2b. Corporate Pages ("/corporate/:slug", "/about", "/who-we-are", "/blogs")
    corp_pages = (hp.corporate_nav_pages or []) if hp else []
    for item in corp_pages:
        slug = slugify_simple(item.get("slug") or item.get("title") or "page")
        urls = [f"/corporate/{slug}"]
        if slug == "about-us":
            urls.extend(["/about", "/who-we-are"])
        elif slug == "blogs":
            urls.extend(["/blog", "/blogs"])
        page_doc = {
            "urls": urls,
            "page": item.get("title") or slug,
            "slug": slug,
            "data": item,
        }
        rel = f"pages/corporate/{slug}.json"
        write_json(OUTPUT_DIR / rel, page_doc)
        url_routes.append({"urls": urls, "page": page_doc["page"], "file": rel})

    # 2c. Services Nav Pages ("/services/:slug")
    svc_pages = (hp.services_nav_pages or []) if hp else []
    for item in svc_pages:
        slug = slugify_simple(item.get("slug") or item.get("title") or "service")
        url = f"/services/{slug}"
        page_doc = {
            "url": url,
            "page": item.get("title") or slug,
            "slug": slug,
            "data": item,
        }
        rel = f"pages/services/{slug}.json"
        write_json(OUTPUT_DIR / rel, page_doc)
        url_routes.append({"url": url, "page": page_doc["page"], "file": rel})

    # 2d. Service Center ("/service-center", "/service-center/:slug")
    svc_center_payload = {
        "urls": ["/service-center", "/service-center/:slug"],
        "page": "Service Center",
        "services_items": hp.services_items if hp else [],
        "service_categories": serialize_qs(ServiceCategory.objects.all()),
        "service_brands": serialize_qs(ServiceBrand.objects.all()),
        "repair_products": serialize_qs(RepairProduct.objects.all()),
        "repair_product_brands": serialize_qs(RepairProductBrand.objects.all()),
        "repair_common_issues": serialize_qs(RepairCommonIssue.objects.all()),
    }
    write_json(PAGES_DIR / "service_center.json", svc_center_payload)
    url_routes.append({"urls": svc_center_payload["urls"], "page": "Service Center", "file": "pages/service_center.json"})

    # 2e. Solutions ("/solutions", "/channel-partner", "/solutions/:slug")
    solutions_rows = serialize_qs(CompanySolution.objects.all().order_by("order", "-created_at"))
    solutions_payload = {
        "urls": ["/solutions", "/channel-partner", "/solutions/:slug"],
        "page": "Solutions & Channel Partner",
        "channel_partner_page": hp.channel_partner_page if hp else {},
        "showcase_items": hp.products_items if hp else [],
        "company_solutions": solutions_rows,
    }
    write_json(PAGES_DIR / "solutions.json", solutions_payload)
    url_routes.append({"urls": solutions_payload["urls"], "page": "Solutions", "file": "pages/solutions.json"})

    # 2f. Store Locations ("/stores", "/store-locations")
    stores_payload = {
        "urls": ["/stores", "/store-locations"],
        "page": "Store Locations",
        "location_title": footer.location_title if footer else "Our Store Locations",
        "store_locations": serialize_qs(StoreLocation.objects.all().order_by("order", "name")),
    }
    write_json(PAGES_DIR / "store_locations.json", stores_payload)
    url_routes.append({"urls": stores_payload["urls"], "page": "Store Locations", "file": "pages/store_locations.json"})

    # 2g. Policies & Footer ("/privacy", "/return-policy", "/terms", "/contact")
    policies_payload = {
        "urls": ["/privacy", "/return-policy", "/terms", "/contact"],
        "page": "Policies, Contact & Footer Settings",
        "footer_settings": serialize_qs([footer]) if footer else [],
        "company_contact": {
            "name": company.name if company else "",
            "email": company.email if company else "",
            "phone": company.phone if company else "",
            "address": company.address if company else "",
        },
    }
    write_json(PAGES_DIR / "policies_and_footer.json", policies_payload)
    url_routes.append({"urls": policies_payload["urls"], "page": "Policies & Footer", "file": "pages/policies_and_footer.json"})

    # 2h. Offers ("/offers")
    offers_payload = {
        "url": "/offers",
        "page": "Special Offers",
        "special_offers": serialize_qs(SpecialOffer.objects.all().order_by("order", "-created_at")),
    }
    write_json(PAGES_DIR / "offers.json", offers_payload)
    url_routes.append({"url": "/offers", "page": "Special Offers", "file": "pages/offers.json"})

    # 2i. Categories, Brands, Collections ("/category/:slug", "/brand/:slug", "/products/*")
    catalog_payload = {
        "urls": ["/category/:slug", "/brand/:slug", "/products/*"],
        "page": "Categories, Brands & Collections",
        "categories": serialize_qs(ordered_categories),
        "brands": serialize_qs(Brand.objects.all().order_by("name")),
        "collections": serialize_qs(Collection.objects.all().order_by("name")),
        "category_features": serialize_qs(CategoryFeature.objects.all()),
    }
    write_json(PAGES_DIR / "categories_and_brands.json", catalog_payload)
    url_routes.append({"urls": catalog_payload["urls"], "page": "Categories & Brands", "file": "pages/categories_and_brands.json"})

    # 2j. Products ("/product/:slug")
    products_payload = {
        "urls": ["/product/:slug", "/products/*"],
        "page": "Products",
        "count": Product.objects.count(),
        "products": serialize_qs(Product.objects.all().order_by("-created_at")),
    }
    write_json(PAGES_DIR / "products.json", products_payload)
    url_routes.append({"urls": products_payload["urls"], "page": "Products", "file": "pages/products.json"})

    # 2k. Frontend Navigation Bar ("/*" - populated Products mega menu, Brands, Services, Corporate)
    from django.db.models import Count

    active_cats = list(Category.objects.filter(company=company, is_active=True).order_by("order", "name")) if company else []
    cat_children: dict = {}
    for cat in active_cats:
        cat_children.setdefault(cat.parent_id, []).append(cat)

    direct_cat_counts = dict(
        Product.objects.filter(company=company, is_active=True, category__isnull=False)
        .values("category_id")
        .annotate(c=Count("id"))
        .values_list("category_id", "c")
    ) if company else {}

    rolled_cat_counts: dict = {}

    def _rollup_cat(cid, seen=None):
        if seen is None:
            seen = set()
        if cid in seen:
            return 0
        if cid in rolled_cat_counts:
            return rolled_cat_counts[cid]
        seen.add(cid)
        total = direct_cat_counts.get(cid, 0)
        for ch in cat_children.get(cid, []):
            total += _rollup_cat(ch.id, seen)
        rolled_cat_counts[cid] = total
        return total

    for cat in active_cats:
        _rollup_cat(cat.id)

    nav_product_columns = []
    for root in cat_children.get(None, []):
        root_count = rolled_cat_counts.get(root.id, 0)
        if root_count <= 0:
            continue
        items = [
            {
                "label": f"All {root.name}",
                "slug": root.slug,
                "href": f"/category/{root.slug}",
                "product_count": root_count,
            }
        ]
        for ch in cat_children.get(root.id, []):
            ch_count = rolled_cat_counts.get(ch.id, 0)
            if ch_count > 0:
                items.append(
                    {
                        "label": ch.name,
                        "slug": ch.slug,
                        "href": f"/category/{ch.slug}",
                        "product_count": ch_count,
                    }
                )
        nav_product_columns.append(
            {
                "heading": root.name,
                "slug": root.slug,
                "product_count": root_count,
                "items": items,
            }
        )

    brand_counts = dict(
        Product.objects.filter(company=company, is_active=True, brand__isnull=False)
        .values("brand_id")
        .annotate(c=Count("id"))
        .values_list("brand_id", "c")
    ) if company else {}

    nav_brands = []
    for br in (Brand.objects.filter(company=company, is_active=True).order_by("name") if company else []):
        b_count = brand_counts.get(br.id, 0)
        if b_count > 0:
            nav_brands.append(
                {
                    "id": br.id,
                    "name": br.name,
                    "slug": br.slug,
                    "logo": br.logo,
                    "product_count": b_count,
                    "href": f"/brand/{br.slug}",
                }
            )

    navbar_payload = {
        "url": "/*",
        "page": "Frontend Navigation Bar",
        "products_mega_columns": nav_product_columns,
        "brands": nav_brands,
        "services_menu": [
            {
                "label": s.get("title", ""),
                "href": f"/services/{slugify_simple(s.get('slug') or s.get('title') or '')}",
            }
            for s in ((hp.services_nav_pages or []) if hp else [])
        ],
        "corporate_menu": [
            {
                "label": c.get("title", ""),
                "href": f"/corporate/{slugify_simple(c.get('slug') or c.get('title') or '')}",
            }
            for c in ((hp.corporate_nav_pages or []) if hp else [])
            if slugify_simple(c.get("slug") or c.get("title") or "") not in ("about-us", "about")
        ],
    }
    write_json(PAGES_DIR / "navbar.json", navbar_payload)
    url_routes.append({"url": "/*", "page": "Frontend Navigation Bar", "file": "pages/navbar.json"})

    # ------------------------------------------------------------------
    # 3. Manifest
    # ------------------------------------------------------------------
    eonproduct_dir = OUTPUT_DIR / "eonproduct"
    eonproduct_count = len(list(eonproduct_dir.glob("*.json"))) if eonproduct_dir.exists() else 0

    manifest = {
        "exported_at": timezone.now().isoformat(),
        "company_slug": company.slug if company else "",
        "company_name": company.name if company else "",
        "restore_command": "python restore_all_page_data.py",
        "manage_restore_command": "python manage.py restore_all_data",
        "eonproduct_dir": "eonproduct",
        "eonproduct_files_count": eonproduct_count,
        "url_pages": url_routes,
        "db_backup_counts": db_counts,
    }
    write_json(OUTPUT_DIR / "manifest.json", manifest)

    print("=" * 60)
    print(f"Exported all page & database JSON files to: {OUTPUT_DIR}")
    print(f"Total URL page entries in manifest: {len(url_routes)}")
    print("DB backup record counts:")
    for fname, cnt in db_counts.items():
        if cnt > 0:
            print(f"  {fname}: {cnt}")
    print("=" * 60)


if __name__ == "__main__":
    export_all()
