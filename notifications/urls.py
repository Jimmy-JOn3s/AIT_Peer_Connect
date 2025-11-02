from django.urls import path
from .views import (
    NotificationListCreateView, NotificationDetailView, 
    user_notifications, mark_notification_read
)

urlpatterns = [
    # Notification endpoints
    path('', NotificationListCreateView.as_view(), name='notification_list_create'),
    path('<int:notification_id>/', NotificationDetailView.as_view(), name='notification_detail'),
    path('<int:notification_id>/read/', mark_notification_read, name='mark_notification_read'),
    path('user/<int:user_id>/', user_notifications, name='user_notifications'),
    path('user/', user_notifications, name='current_user_notifications'),
]