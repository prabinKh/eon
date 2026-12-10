from rest_framework import permissions

from account.permissions import is_store_admin


def _role(user):
    return getattr(user, 'role', None) if user and getattr(user, 'is_authenticated', False) else None


def is_sales(user):
    return _role(user) == 'sales'


def is_support(user):
    return _role(user) == 'support'


def dealer_profile_of(user):
    """The active dealer profile of a dealer account, or None."""
    if _role(user) != 'dealer':
        return None
    profile = getattr(user, 'dealer_profile', None)
    return profile if profile and profile.is_active else None


def can_access_dealer(user, dealer):
    """Main admin sees every dealer, a sales person only their own dealers, a dealer only themself."""
    if is_store_admin(user):
        return True
    if is_sales(user):
        return dealer.sales_person_id == user.id
    return _role(user) == 'dealer' and dealer.user_id == user.id and dealer.is_active


class IsAdminOrSales(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_store_admin(request.user) or is_sales(request.user)


class IsAdminOrSupport(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_store_admin(request.user) or is_support(request.user)
