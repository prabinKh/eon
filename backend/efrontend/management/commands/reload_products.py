"""Delete every product and load them all again from all_page_data_json/db_backup/06_products.json.

    python manage.py reload_products --confirm

What it does, in one database transaction (any error rolls everything back):
  1. Remembers which reviews, wishlist entries and order lines belong to which product (by slug).
  2. Deletes all products of the store company.
  3. Makes sure every category and brand the products need exists. Existing ones are only matched
     by slug, never overwritten, so admin edits to categories and brands are kept.
  4. Loads all products from the JSON exactly as stored there (full image URLs stay full URLs).
  5. Puts the reviews, wishlist entries and order lines back on the reloaded products.

Product edits made in the admin since the JSON was exported are replaced by the JSON data.
On the server the deploy workflow runs this once only (see .github/workflows/main.yml).
"""
import json
from pathlib import Path

from django.conf import settings
from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

DATA_DIR = Path(settings.BASE_DIR) / "all_page_data_json" / "db_backup"


def _rows(name):
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


class Command(BaseCommand):
    help = "Delete all products and reload them from all_page_data_json/db_backup/06_products.json."

    def add_arguments(self, parser):
        parser.add_argument("--confirm", action="store_true", help="Required: really delete and reload all products.")

    def handle(self, *args, **options):
        if not options["confirm"]:
            raise CommandError("This deletes every product. Run again with --confirm to go ahead.")

        from django.core import serializers
        from company.models import Company
        from efrontend.models import Brand, Category, OrderItem, Product, Review, Wishlist

        product_rows = _rows("06_products.json")
        company_ids = {r["fields"]["company"] for r in product_rows}
        if len(company_ids) != 1:
            raise CommandError(f"Expected products of one company in the JSON, found {sorted(company_ids)}.")
        company = Company.objects.filter(pk=company_ids.pop()).first() or Company.objects.filter(is_active=True).first()
        if company is None:
            raise CommandError("No company in the database. Run restore_all_data first.")

        with transaction.atomic():
            # 1. what points at products today, remembered by slug
            slug_of = dict(Product.objects.filter(company=company).values_list("pk", "slug"))
            reviews = [(r, slug_of.get(r.product_id)) for r in Review.objects.filter(product_id__in=slug_of)]
            wishes = [(w, slug_of.get(w.product_id)) for w in Wishlist.objects.filter(product_id__in=slug_of)]
            order_lines = list(OrderItem.objects.filter(product_id__in=slug_of).values_list("pk", "product_id"))

            # 2. delete
            deleted = Product.objects.filter(company=company).count()
            Product.objects.filter(company=company).delete()

            # 3. categories and brands: match by slug, create only what is missing (parents first)
            remap = {}

            def ensure(model, rows, parent_field=None):
                created = 0
                pending = list(rows)
                while pending:
                    progressed, later = False, []
                    for row in pending:
                        f = dict(row["fields"])
                        parent = f.get(parent_field) if parent_field else None
                        if parent and parent not in remap:
                            later.append(row)
                            continue
                        existing = model.objects.filter(company=company, slug=f["slug"]).first()
                        if existing is None:
                            obj = next(serializers.deserialize("json", json.dumps([row]))).object
                            obj.company = company
                            if parent_field:
                                setattr(obj, f"{parent_field}_id", remap.get(parent))
                            obj.save()
                            existing = obj
                            created += 1
                        remap[row["pk"]] = existing.pk if isinstance(existing.pk, int) else str(existing.pk)
                        progressed = True
                    if not progressed:  # parent missing from the JSON: attach at top level
                        for row in later:
                            row["fields"][parent_field] = None
                    pending = later
                return created

            new_categories = ensure(Category, _rows("04_categories.json"), parent_field="parent")
            new_brands = ensure(Brand, _rows("05_brands.json"))

            # 4. products, exactly as in the JSON
            for row in product_rows:
                f = row["fields"]
                f["company"] = company.pk
                f["category"] = remap.get(f.get("category"), f.get("category"))
                f["brand"] = remap.get(f.get("brand"), f.get("brand"))
            loaded = 0
            for obj in serializers.deserialize("json", json.dumps(product_rows)):
                obj.save()
                loaded += 1

            # 5. reviews, wishlists and order lines back on the products with the same slug
            new_pk = dict((slug, pk) for pk, slug in Product.objects.filter(company=company).values_list("pk", "slug"))
            old_slug = slug_of
            kept = {"reviews": 0, "wishlist": 0, "order lines": 0}
            for review, slug in reviews:
                if slug in new_pk:
                    review.product_id = new_pk[slug]
                    review.save(force_insert=True)
                    kept["reviews"] += 1
            for wish, slug in wishes:
                if slug in new_pk:
                    wish.product_id = new_pk[slug]
                    wish.save(force_insert=True)
                    kept["wishlist"] += 1
            for line_pk, old_product in order_lines:
                slug = old_slug.get(old_product)
                if slug in new_pk:
                    OrderItem.objects.filter(pk=line_pk).update(product_id=new_pk[slug])
                    kept["order lines"] += 1

        # outside the transaction: caches, live-refresh version and search index
        cache.clear()
        try:
            from efrontend import content_version
            content_version.bump()
        except Exception:
            pass
        try:
            from efrontend import search
            if search.is_enabled():
                search.sync_all(recreate=True)
        except Exception as exc:
            self.stdout.write(f"Search index not refreshed ({exc}); run typesense_sync later.")

        self.stdout.write(self.style.SUCCESS(
            f"Products deleted: {deleted} | reloaded: {loaded} | new categories: {new_categories} | "
            f"new brands: {new_brands} | kept {kept['reviews']} reviews, {kept['wishlist']} wishlist entries, "
            f"{kept['order lines']} order lines"
        ))
