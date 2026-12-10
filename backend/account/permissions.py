from rest_framework import permissions
from account.models import User

class IsSuperAdmin(permissions.BasePermission):
    """
    Allows access only to Super Admins.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            (request.user.role == User.Role.SUPER_ADMIN or request.user.is_superuser)
        )

class IsCompanyAdmin(permissions.BasePermission):
    """
    Allows access only to Company Admins who belong to the current request company.
    """
    def has_permission(self, request, view):
        # Basic role check
        is_admin_role = (
            request.user and 
            request.user.is_authenticated and 
            request.user.role == User.Role.COMPANY_ADMIN
        )
        
        # Verify company match if request.company is set by middleware
        # Note: If request.company is None, it means the tenant couldn't be identified.
        if is_admin_role and request.company:
            return request.user.company == request.company
            
        return False

class IsCompanyUser(permissions.BasePermission):
    """
    Generic permission for any user belonging to the current company.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            request.company and 
            request.user.company == request.company
        )


ADMIN_ROLES = ('superadmin', 'company_admin', 'staff')


def is_store_admin(user):
    """True for any user allowed into the admin panel (staff, company admins, super admins)."""
    return bool(
        user and getattr(user, 'is_authenticated', False) and (
            getattr(user, 'is_admin', False) or getattr(user, 'is_staff', False)
            or getattr(user, 'is_superuser', False) or getattr(user, 'role', None) in ADMIN_ROLES
        )
    )


class IsStoreAdmin(permissions.BasePermission):
    """Admin-panel access: staff, company admins and super admins."""

    def has_permission(self, request, view):
        return is_store_admin(request.user)


class IsStoreAdminOrReadOnly(permissions.BasePermission):
    """Anyone may read; only admin-panel users may write."""

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_store_admin(request.user)
