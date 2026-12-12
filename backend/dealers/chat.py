"""
Shared pieces of the WhatsApp-style chats (dealer conversations and customer enquiries):
product cards, quoted replies and the edit/delete time window.
"""
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

DELETED_TEXT = 'This message was deleted'


def edit_window():
    return timedelta(minutes=getattr(settings, 'CHAT_EDIT_WINDOW_MINUTES', 15))


def can_still_change(created_at):
    """True while the sender may still edit or delete a message."""
    return bool(created_at) and timezone.now() - created_at <= edit_window()


def edit_deadline(created_at):
    return created_at + edit_window() if created_at else None


def find_product(slug, company=None):
    """A visible product by slug (only real products can be attached to a message)."""
    from efrontend.models import Product

    slug = (slug or '').strip().strip('/').split('/')[-1]
    if not slug:
        return None
    qs = Product.objects.select_related('brand', 'category').filter(slug=slug, is_active=True)
    if company is not None:
        qs = qs.filter(company=company)
    return qs.first()


def product_card(product):
    """Everything the chat needs to draw the product card."""
    if not product:
        return None
    brand = product.brand.name if product.brand_id and product.brand else (product.brand_name or '')
    return {
        'id': str(product.id),
        'slug': product.slug,
        'url': f'/product/{product.slug}',
        'name': product.name,
        'image': product.image or '',
        'brand': brand,
        'category': product.category.name if product.category_id and product.category else '',
        'in_stock': bool(product.in_stock),
    }


def quote(sender_name, text, is_deleted, product=None):
    """Short preview shown above a reply, like WhatsApp's quoted message."""
    if is_deleted:
        snippet = DELETED_TEXT
    else:
        snippet = (text or '').strip() or (f'Product: {product.name}' if product else 'Attachment')
    return {'sender_name': sender_name, 'text': snippet[:160], 'is_deleted': bool(is_deleted)}
