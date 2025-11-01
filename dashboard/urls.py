from django.urls import path
from . import views

app_name = 'dashboard'

urlpatterns = [
    path('stats/', views.user_dashboard_stats, name='user_dashboard_stats'),
    path('quick-stats/', views.user_quick_stats, name='user_quick_stats'),
    path('system-overview/', views.system_overview, name='system_overview'),
]