"""
One-command restore script for all database & page data exported by
`export_all_page_data.py` into `all_page_data_json/`.

Usage (on any server after running `python manage.py migrate`):
    python restore_all_page_data.py

Optional:
    python restore_all_page_data.py --sync-pages
        Also syncs edited `pages/corporate/*.json` and `pages/services/*.json`
        back into `HomePageContent`.
"""

import argparse
import json
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "fixitall_backend.settings")

import django

django.setup()

from django.apps import apps
from django.core import serializers
from django.core.cache import cache
from django.core.management.color import no_style
from django.db import connection, transaction

from company.models import Company, FooterSettings
from efrontend import media_utils
from efrontend.models import Brand, Category, HomePageContent, Product

DATA_DIR = BASE_DIR / "all_page_data_json"
DB_BACKUP_DIR = DATA_DIR / "db_backup"
PAGES_DIR = DATA_DIR / "pages"
EONPRODUCT_DIR = DATA_DIR / "eonproduct"


def restore_model_file(
    path: Path,
    defer_user_company: bool = False,
    id_remap: dict[tuple[str, object], object] | None = None,
    keep_existing_company_active: bool = False,
) -> tuple[int, list[tuple]]:
    raw = path.read_text(encoding="utf-8").strip()
    if not raw or raw == "[]":
        return 0, []

    if id_remap is None:
        id_remap = {}

    deferred_user_companies: list[tuple] = []
    restored = 0

    for deserialized in serializers.deserialize("json", raw):
        obj = deserialized.object
        model_cls = type(obj)

        for field in model_cls._meta.concrete_fields:
            if not field.is_relation:
                continue
            related_model = field.remote_field.model
            related_pk = getattr(obj, field.attname)
            remapped_pk = id_remap.get((related_model._meta.label_lower, related_pk), related_pk)
            if remapped_pk != related_pk:
                setattr(obj, field.attname, remapped_pk)

        for field_name, values in deserialized.m2m_data.items():
            related_model = model_cls._meta.get_field(field_name).remote_field.model
            deserialized.m2m_data[field_name] = [
                id_remap.get((related_model._meta.label_lower, value), value)
                for value in values
            ]

        # Defer MyUser.company until Companies exist on a fresh DB
        if defer_user_company and model_cls._meta.label == "account.MyUser":
            comp_id = getattr(obj, "company_id", None)
            if comp_id and not Company.objects.filter(pk=comp_id).exists():
                deferred_user_companies.append((obj.pk, comp_id))
                obj.company_id = None

        if keep_existing_company_active and model_cls is Company:
            if Company.objects.filter(is_active=True).exclude(pk=obj.pk).exists():
                obj.is_active = False
        if model_cls is Company:
            obj.admin_password = ""

        # Handle OneToOneField models safely (FooterSettings / HomePageContent)
        if model_cls in (FooterSettings, HomePageContent):
            comp_id = getattr(obj, "company_id", None)
            if comp_id:
                existing = model_cls.objects.filter(company_id=comp_id).first()
                if existing and existing.pk != obj.pk:
                    id_remap[(model_cls._meta.label_lower, obj.pk)] = existing.pk
                    for f in model_cls._meta.concrete_fields:
                        if f.primary_key or f.name == "company":
                            continue
                        setattr(existing, f.attname, getattr(obj, f.attname))
                    existing.save()
                    restored += 1
                    continue

        # Handle Category/Brand/Product unique_together (company, slug)
        if model_cls in (Category, Brand, Product):
            existing = model_cls.objects.filter(company_id=obj.company_id, slug=obj.slug).first()
            if existing and existing.pk != obj.pk:
                id_remap[(model_cls._meta.label_lower, obj.pk)] = existing.pk
                for f in model_cls._meta.concrete_fields:
                    if f.primary_key or f.name == "company":
                        continue
                    setattr(existing, f.attname, getattr(obj, f.attname))
                existing.save()
                if deserialized.m2m_data:
                    for field_name, values in deserialized.m2m_data.items():
                        getattr(existing, field_name).set(values)
                restored += 1
                continue

        deserialized.save()
        restored += 1

    return restored, deferred_user_companies


def sync_page_files_into_homepage() -> None:
    hp = HomePageContent.objects.first()
    if not hp:
        return

    corp_dir = PAGES_DIR / "corporate"
    if corp_dir.exists():
        corp_list = []
        for fpath in sorted(corp_dir.glob("*.json")):
            doc = json.loads(fpath.read_text(encoding="utf-8"))
            if isinstance(doc.get("data"), dict):
                corp_list.append(doc["data"])
        if corp_list:
            hp.corporate_nav_pages = corp_list

    svc_dir = PAGES_DIR / "services"
    if svc_dir.exists():
        svc_list = []
        for fpath in sorted(svc_dir.glob("*.json")):
            doc = json.loads(fpath.read_text(encoding="utf-8"))
            if isinstance(doc.get("data"), dict):
                svc_list.append(doc["data"])
        if svc_list:
            hp.services_nav_pages = svc_list

    hp.save()


def reset_db_sequences() -> None:
    sequence_sql = connection.ops.sequence_reset_sql(no_style(), apps.get_models())
    if sequence_sql:
        with connection.cursor() as cursor:
            for sql in sequence_sql:
                cursor.execute(sql)


def restore_all(
    sync_pages: bool = False,
    from_eonproduct: bool = False,
    download_media: bool = False,
    keep_existing_company_active: bool = False,
) -> None:
    if not DB_BACKUP_DIR.exists():
        raise FileNotFoundError(f"Backup directory not found: {DB_BACKUP_DIR}")

    files = sorted(DB_BACKUP_DIR.glob("*.json"))
    print(f"Restoring database from '{DATA_DIR}' ({len(files)} backup files)...")

    total_records = 0
    deferred_users: list[tuple] = []
    id_remap: dict[tuple[str, object], object] = {}

    # Skip external HTTP media downloads inside model.save() during offline/fast restore
    orig_loc_prod = media_utils.localize_product_media
    orig_loc_brand = media_utils.localize_brand_media
    orig_loc_cat = media_utils.localize_category_media
    media_utils.localize_product_media = lambda *a, **kw: None
    media_utils.localize_brand_media = lambda *a, **kw: None
    media_utils.localize_category_media = lambda *a, **kw: None

    try:
        with transaction.atomic():
            for fpath in files:
                if from_eonproduct and fpath.name.startswith("06_products"):
                    continue
                is_users = fpath.name.startswith("01_users")
                count, deferred = restore_model_file(
                    fpath,
                    defer_user_company=is_users,
                    id_remap=id_remap,
                    keep_existing_company_active=(
                        keep_existing_company_active and fpath.name.startswith("02_companies")
                    ),
                )
                deferred_users.extend(deferred)
                total_records += count
                if count > 0:
                    print(f"  [OK] {fpath.name}: {count} record(s)")

            if deferred_users:
                MyUser = apps.get_model("account", "MyUser")
                for user_pk, comp_id in deferred_users:
                    MyUser.objects.filter(pk=user_pk).update(company_id=comp_id)

            if sync_pages:
                sync_page_files_into_homepage()
                print("  [OK] Synced pages/corporate/*.json and pages/services/*.json into HomePageContent")

            # Clean up any orphan HomePageContent created without company (e.g. concurrent dev-server ping during reset)
            if HomePageContent.objects.filter(company__isnull=False).exists():
                HomePageContent.objects.filter(company__isnull=True).delete()
    finally:
        media_utils.localize_product_media = orig_loc_prod
        media_utils.localize_brand_media = orig_loc_brand
        media_utils.localize_category_media = orig_loc_cat

    # Also ensure every JSON file inside `all_page_data_json/eonproduct/` is in the DB
    if EONPRODUCT_DIR.exists():
        import import_eonproduct

        if from_eonproduct:
            company = Company.objects.filter(id=1).first() or Company.objects.first()
            if company:
                Product.objects.filter(company=company).delete()
        added = import_eonproduct.run_import(
            source_dir=EONPRODUCT_DIR,
            download_media=download_media,
            only_missing=not from_eonproduct,
        )
        print(f"  [OK] Checked '{EONPRODUCT_DIR.name}/' product folder -> newly inserted: {added}")

    reset_db_sequences()
    cache.clear()

    print("=" * 60)
    print(f"RESTORE COMPLETE! Processed {total_records} backup record(s).")
    print(
        f"Companies: {Company.objects.count()} | Brands: {Brand.objects.count()} | "
        f"Categories: {Category.objects.count()} | Products: {Product.objects.count()} | "
        f"HomePageContent: {HomePageContent.objects.count()}"
    )
    print("=" * 60)


def main() -> None:
    parser = argparse.ArgumentParser(description="Restore all page & database JSON files into Django DB")
    parser.add_argument("--sync-pages", action="store_true", help="Also overwrite HomePageContent nav pages from pages/ JSONs")
    parser.add_argument("--from-eonproduct", action="store_true", help="Rebuild all products fresh from all_page_data_json/eonproduct/*.json")
    parser.add_argument("--download-media", action="store_true", help="Download external product images/docs locally during import")
    args = parser.parse_args()
    restore_all(
        sync_pages=args.sync_pages,
        from_eonproduct=args.from_eonproduct,
        download_media=args.download_media,
    )


if __name__ == "__main__":
    main()
