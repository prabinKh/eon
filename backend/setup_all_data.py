"""
Single-command script to populate the entire database from `all_page_data_json/`
(users, company, footer settings, hero banners, store locations, solutions,
corporate & service pages in HomePageContent, categories, brands, and all
products including `all_page_data_json/eonproduct/*.json`).

Usage:
    python setup_all_data.py
    python setup_all_data.py --download-media
"""

import argparse
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "fixitall_backend.settings")

import django

django.setup()

import restore_all_page_data
from account.models import MyUser
from company.models import Company, FooterSettings
from efrontend.models import (
    Brand,
    Category,
    CompanySolution,
    HeroSetting,
    HomePageContent,
    Product,
    StoreLocation,
)


def main() -> None:
    parser = argparse.ArgumentParser(description="Insert all site & product JSON data into database")
    parser.add_argument(
        "--sync-pages",
        action="store_true",
        help="Also apply edits from all_page_data_json/pages/corporate/*.json and pages/services/*.json",
    )
    parser.add_argument(
        "--from-eonproduct",
        action="store_true",
        help="Rebuild all products fresh from all_page_data_json/eonproduct/*.json",
    )
    parser.add_argument(
        "--download-media",
        action="store_true",
        help="Download external product images/PDFs locally into media/",
    )
    args = parser.parse_args()

    restore_all_page_data.restore_all(
        sync_pages=args.sync_pages,
        from_eonproduct=args.from_eonproduct,
        download_media=args.download_media,
    )

    print("\nFinal Database Summary:")
    print(f"  Users           : {MyUser.objects.count()}")
    print(f"  Companies       : {Company.objects.count()}")
    print(f"  FooterSettings  : {FooterSettings.objects.count()}")
    print(f"  HeroSettings    : {HeroSetting.objects.count()}")
    print(f"  StoreLocations  : {StoreLocation.objects.count()}")
    print(f"  CompanySolutions: {CompanySolution.objects.count()}")
    print(f"  HomePageContent : {HomePageContent.objects.count()}")
    print(f"  Categories      : {Category.objects.count()}")
    print(f"  Brands          : {Brand.objects.count()}")
    print(f"  Products        : {Product.objects.count()}")

    nav_roots = [
        c.name
        for c in Category.objects.filter(parent__isnull=True, is_active=True).order_by("order", "name")
        if Product.objects.filter(category__in=c.get_descendants(include_self=True), is_active=True).exists()
    ]
    nav_brands = [
        b.name
        for b in Brand.objects.filter(is_active=True).order_by("name")
        if Product.objects.filter(brand=b, is_active=True).exists()
    ]
    print(f"  Navbar Categories ({len(nav_roots)}): {', '.join(nav_roots)}")
    print(f"  Navbar Brands     ({len(nav_brands)}): {', '.join(nav_brands)}")


if __name__ == "__main__":
    main()
