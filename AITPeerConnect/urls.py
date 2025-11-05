from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

# Organized URL patterns by app
api_urlpatterns = [
    # Utility endpoints (ping, health check, migrations)
    path('', include('utilities.urls')),
    
    # Authentication endpoints (users, JWT tokens)
    path('auth/', include('authentication.urls')),
    
    # Groups endpoints
    path('groups/', include('groups.urls')),
    # Discussions endpoints
    path('discussions/', include('discussions.urls')),
    
    # Facilities endpoints
    path('facilities/', include('facilities.urls')),
    
    # Bookings endpoints
    path('bookings/', include('bookings.urls')),
    
    # Notifications endpoints
    path('notifications/', include('notifications.urls')),
    
    # Core endpoints (audit logs, feedback)
    path('core/', include('core.urls')),
]

urlpatterns = [
    # New organized API structure
    path('api/', include(api_urlpatterns)),
    
    # Dashboard endpoints  
    path('api/dashboard/', include('dashboard.urls')),
]

# Serve static files during development
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
