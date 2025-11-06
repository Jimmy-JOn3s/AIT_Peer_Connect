"""
Custom permissions for the core app
"""
from rest_framework import permissions


class IsAdminUser(permissions.BasePermission):
    """
    Permission class to allow only admin users to access certain views.
    Checks the 'role' field on the User model.
    """
    
    def has_permission(self, request, view):
        # Check if user is authenticated
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Check if user has admin role
        return request.user.role == 'admin'


class IsAdminOrOwner(permissions.BasePermission):
    """
    Permission class to allow admin users full access,
    or allow users to access only their own records.
    """
    
    def has_permission(self, request, view):
        # Must be authenticated
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        # Admin can access everything
        if request.user.role == 'admin':
            return True
        
        # User can only access their own records
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        return False
