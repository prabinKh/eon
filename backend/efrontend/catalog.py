"""
Helpers that load a company's whole category tree in a couple of queries, so
serializers never walk parent/child relations one query at a time.
"""
from django.db.models import Count


def build_category_maps(company, active_only=True):
    """
    Returns a dict with:
      by_id          {id: Category}  (brands prefetched)
      children       {parent_id: [Category, ...]} ordered by (order, name)
      path           {id: "root/child/leaf"}
      hierarchy      {id: [{"name", "slug", "full_path"}, ...]} root -> self
      depth          {id: int}
    """
    from .models import Category

    qs = Category.objects.all()
    if company is not None:
        qs = qs.filter(company=company)
    if active_only:
        qs = qs.filter(is_active=True)
    cats = list(qs.prefetch_related('brands').order_by('order', 'name'))

    by_id = {c.id: c for c in cats}
    children = {}
    for c in cats:
        children.setdefault(c.parent_id, []).append(c)

    path, hierarchy, depth = {}, {}, {}
    for cid, cat in by_id.items():
        chain, seen, curr = [], set(), cat
        while curr is not None and curr.id not in seen:
            seen.add(curr.id)
            chain.insert(0, curr)
            curr = by_id.get(curr.parent_id)
        slugs = [c.slug for c in chain]
        path[cid] = "/".join(slugs)
        depth[cid] = len(chain) - 1
        hierarchy[cid] = [
            {"name": c.name, "slug": c.slug, "full_path": "/".join(slugs[: i + 1])}
            for i, c in enumerate(chain)
        ]

    return {"by_id": by_id, "children": children, "path": path, "hierarchy": hierarchy, "depth": depth}


def rolled_up_product_counts(company, children_map):
    """Active product count per category, including every descendant category."""
    from .models import Product

    direct = dict(
        Product.objects.filter(company=company, is_active=True, category__isnull=False)
        .values('category_id')
        .annotate(c=Count('id'))
        .values_list('category_id', 'c')
    )
    totals = {}

    def total(cid, seen):
        if cid in totals:
            return totals[cid]
        if cid in seen:
            return 0
        seen.add(cid)
        value = direct.get(cid, 0) + sum(total(child.id, seen) for child in children_map.get(cid, []))
        totals[cid] = value
        return value

    for parent_id, kids in children_map.items():
        for child in kids:
            total(child.id, set())
    return totals


def cached_response(request, prefix, build, timeout=600):
    """
    Cache a view's serialized payload per full URL (query string included).
    Catalog caches are cleared whenever catalog data changes (see signals.py).
    """
    from django.core.cache import cache

    key = f"{prefix}:{request.get_full_path()}"
    data = cache.get(key)
    if data is None:
        data = build()
        cache.set(key, data, timeout)
    return data
