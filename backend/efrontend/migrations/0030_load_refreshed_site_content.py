"""
One-time content refresh (Dec 2026).

Deletes the existing site content (home page sections, corporate / services / solutions /
service-center pages, store locations, footer settings) and inserts the refreshed content from
backend/all_page_data_json/db_backup/. Also updates the company's address, logo and description
and the brand logos.

It runs once per database: `migrate` (run by entrypoint.sh on every deploy) records it in
django_migrations and never runs it again. Everything happens in one transaction, and the JSON
is checked before anything is deleted, so a problem leaves the existing content untouched.
"""
import json
from pathlib import Path

from django.db import migrations, models

DATA_DIR = Path(__file__).resolve().parents[2] / "all_page_data_json" / "db_backup"
SKIP = {"created_at", "updated_at"}


def _rows(name):
    path = DATA_DIR / name
    if not path.exists():
        raise RuntimeError(f"Content refresh: {path} is missing")
    return json.loads(path.read_text(encoding="utf-8"))


def _field_values(model, fields, company):
    """Map fixture fields onto the model's fields; the company is always the site's own."""
    names = {f.name: f for f in model._meta.concrete_fields}
    values = {}
    for name, value in fields.items():
        if name in SKIP or name not in names:
            continue
        if name == "company":
            values["company"] = company
        elif names[name].is_relation:
            continue
        else:
            values[name] = value
    return values


def _check_lengths(model, rows, name):
    """PostgreSQL rejects text longer than a field allows (SQLite does not): check first."""
    problems = []
    for row in rows:
        for field, value in row["fields"].items():
            try:
                max_length = getattr(model._meta.get_field(field), "max_length", None)
            except Exception:
                continue
            if max_length and isinstance(value, str) and len(value) > max_length:
                problems.append(f"{name}: {field} is {len(value)} characters (limit {max_length})")
    if problems:
        raise RuntimeError("Content refresh: " + "; ".join(problems))


def load_content(apps, schema_editor):
    Company = apps.get_model("company", "Company")
    FooterSettings = apps.get_model("company", "FooterSettings")
    HomePageContent = apps.get_model("efrontend", "HomePageContent")
    StoreLocation = apps.get_model("efrontend", "StoreLocation")
    Brand = apps.get_model("efrontend", "Brand")

    home_rows = _rows("12_homepage_content.json")
    store_rows = _rows("09_store_locations.json")
    footer_rows = _rows("03_footer_settings.json")
    company_rows = _rows("02_companies.json")
    brand_rows = _rows("05_brands.json")

    # Check the data before deleting anything
    if len(home_rows) != 1 or not home_rows[0]["fields"].get("corporate_nav_pages"):
        raise RuntimeError("Content refresh: 12_homepage_content.json does not look complete")
    if not store_rows or len(footer_rows) != 1 or not company_rows:
        raise RuntimeError("Content refresh: store, footer or company data is missing")

    _check_lengths(HomePageContent, home_rows, "12_homepage_content.json")
    _check_lengths(StoreLocation, store_rows, "09_store_locations.json")
    _check_lengths(FooterSettings, footer_rows, "03_footer_settings.json")
    _check_lengths(Company, company_rows, "02_companies.json")
    _check_lengths(Brand, brand_rows, "05_brands.json")

    company = Company.objects.filter(pk=company_rows[0]["pk"]).first() or Company.objects.order_by("pk").first()
    if company is None:
        print("\n  Content refresh: no company in this database yet, nothing to refresh.")
        return

    # Delete the old content
    HomePageContent.objects.all().delete()
    StoreLocation.objects.all().delete()
    FooterSettings.objects.all().delete()

    # Insert the refreshed content
    for row in home_rows:
        HomePageContent.objects.create(id=row["pk"], **_field_values(HomePageContent, row["fields"], company))
    for row in store_rows:
        StoreLocation.objects.create(id=row["pk"], **_field_values(StoreLocation, row["fields"], company))
    FooterSettings.objects.create(**_field_values(FooterSettings, footer_rows[0]["fields"], company))

    c = company_rows[0]["fields"]
    Company.objects.filter(pk=company.pk).update(address=c["address"], logo=c["logo"], description=c["description"])
    for row in brand_rows:
        if row["fields"].get("logo"):
            Brand.objects.filter(slug=row["fields"]["slug"]).update(logo=row["fields"]["logo"])

    print(f"\n  Content refresh: inserted {len(home_rows)} page-content, {len(store_rows)} store and 1 footer record(s).")


def clear_cache(apps, schema_editor):
    """Historical models send no signals, so drop cached API responses here."""
    try:
        from django.core.cache import cache

        from efrontend.content_version import bump

        bump()
        cache.clear()
    except Exception as exc:  # a cache problem must never block the deploy
        print(f"\n  Content refresh: cache not cleared ({exc}); it expires on its own.")


class Migration(migrations.Migration):
    atomic = True

    dependencies = [
        ("efrontend", "0029_projectors_category"),
        ("company", "0006_company_theme_palette"),
    ]

    operations = [
        # The new store phone holds two numbers (23 characters); the old limit was 20
        migrations.AlterField(
            model_name="storelocation",
            name="phone",
            field=models.CharField(max_length=50),
        ),
        migrations.RunPython(load_content, migrations.RunPython.noop),
        migrations.RunPython(clear_cache, migrations.RunPython.noop),
    ]
