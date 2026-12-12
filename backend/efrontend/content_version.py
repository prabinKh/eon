"""
A small "content version" the storefront polls to know when to refetch.

It changes whenever an admin saves anything (see ContentVersionMiddleware) and whenever
catalog data changes from any source (signals.py clears the cache, which drops the
stored version, so the next read starts a new one).
"""
import time
import uuid

from django.core.cache import cache

KEY = 'site-content-version'

# Writes to these API areas change what visitors see …
WATCHED_PREFIXES = ('/api/admin/', '/api/store/', '/api/companies/', '/api/videos/')
# … except these, which are conversations, logs and per-user data
IGNORED_PARTS = ('activity', 'chat', 'messages', 'notes', 'wishlist', 'cart', 'reviews', 'orders/create',
                 'contact', 'service-tickets', 'enquir', 'track', 'ai-recommend', 'upload')


def current():
    version = cache.get(KEY)
    if version is None:
        version = _new()
        cache.set(KEY, version, None)
    return version


def _new():
    # time for readability, random part so two changes in the same clock tick still differ
    return f'{time.time_ns()}-{uuid.uuid4().hex[:8]}'


def bump():
    cache.set(KEY, _new(), None)


class ContentVersionMiddleware:
    """After a successful write by a store admin to a content API, start a new content version."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.method in ('POST', 'PUT', 'PATCH', 'DELETE') and response.status_code < 400:
            path = request.path
            if path.startswith(WATCHED_PREFIXES) and not any(part in path for part in IGNORED_PARTS):
                from account.permissions import is_store_admin
                # DRF writes the token-authenticated user back onto the Django request
                if is_store_admin(getattr(request, 'user', None)):
                    bump()
        return response
