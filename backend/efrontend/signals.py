"""
Clear the API response cache whenever storefront data changes, from any source
(admin API, Django admin site, management commands, order stock updates).
"""
from django.core.cache import cache
from django.db.models.signals import post_save, post_delete, m2m_changed
from django.dispatch import receiver

from company.models import Company, FooterSettings
from eadmin.models import CategoryFeature
from .models import (
    Category, Brand, Product, HeroSetting, SpecialOffer, HomePageContent,
    CompanySolution, Collection, StoreLocation,
)

CATALOG_MODELS = (
    Category, Brand, Product, HeroSetting, SpecialOffer, HomePageContent,
    CompanySolution, Collection, StoreLocation, CategoryFeature, Company, FooterSettings,
)


def _clear_cache(**kwargs):
    cache.clear()


for _model in CATALOG_MODELS:
    post_save.connect(_clear_cache, sender=_model, dispatch_uid=f"catalog-cache-save-{_model.__name__}")
    post_delete.connect(_clear_cache, sender=_model, dispatch_uid=f"catalog-cache-delete-{_model.__name__}")


@receiver(m2m_changed, sender=Brand.categories.through, dispatch_uid="catalog-cache-brand-categories")
def _brand_categories_changed(**kwargs):
    cache.clear()
