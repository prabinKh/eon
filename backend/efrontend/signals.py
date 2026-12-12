"""
Clear the API response cache whenever storefront data changes, from any source
(admin API, Django admin site, management commands, order stock updates).
"""
from django.core.cache import cache
from django.db import transaction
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
    # Clear again once the change is committed, so a request that ran meanwhile
    # cannot put the old data back into the cache
    transaction.on_commit(cache.clear)


for _model in CATALOG_MODELS:
    post_save.connect(_clear_cache, sender=_model, dispatch_uid=f"catalog-cache-save-{_model.__name__}")
    post_delete.connect(_clear_cache, sender=_model, dispatch_uid=f"catalog-cache-delete-{_model.__name__}")


@receiver(m2m_changed, sender=Brand.categories.through, dispatch_uid="catalog-cache-brand-categories")
def _brand_categories_changed(**kwargs):
    cache.clear()
    transaction.on_commit(cache.clear)


# ------------------------------------------------------------------
# Keep the Typesense product search index in step with the database.
# All of these are no-ops when TYPESENSE_API_KEY is not set, and they
# never raise: a search server outage must not block saving products.
# ------------------------------------------------------------------

def _reindex(queryset):
    from . import search
    if not search.is_enabled():
        return
    ids = list(queryset.values_list("pk", flat=True))
    if not ids:
        return

    def run():
        products = Product.objects.filter(pk__in=ids).select_related("brand", "category")
        search.index_products(list(products))

    transaction.on_commit(run)


@receiver(post_save, sender=Product, dispatch_uid="search-index-product-save")
def _product_saved(sender, instance, **kwargs):
    _reindex(Product.objects.filter(pk=instance.pk))


@receiver(post_delete, sender=Product, dispatch_uid="search-index-product-delete")
def _product_deleted(sender, instance, **kwargs):
    from . import search
    if search.is_enabled():
        product_id = instance.pk
        transaction.on_commit(lambda: search.remove_product(product_id))


@receiver(post_save, sender=Brand, dispatch_uid="search-index-brand-save")
def _brand_saved(sender, instance, **kwargs):
    # Brand name is copied into each product document
    _reindex(Product.objects.filter(brand=instance))


@receiver(post_save, sender=Category, dispatch_uid="search-index-category-save")
def _category_saved(sender, instance, **kwargs):
    _reindex(Product.objects.filter(category=instance))
