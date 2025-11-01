from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from api.views import (
    ping, test_db_connection, run_migrations, search_users,
    UserListCreateView, UserDetailView,
    StudyGroupListCreateView, StudyGroupDetailView,
    GroupMemberListCreateView, GroupMemberDetailView, group_members, join_group, leave_group, check_membership,
    promote_member, demote_member, update_member_role,
    FacilityListCreateView, FacilityDetailView, available_facilities,
    BookingListCreateView, BookingDetailView, user_bookings, update_booking_status, admin_all_bookings,
    NotificationListCreateView, NotificationDetailView, user_notifications, mark_notification_read,
    AuditLogListView,
    FeedbackListCreateView, FeedbackDetailView, facility_feedback, CustomTokenObtainPairView
)
from rest_framework_simplejwt.views import (
    TokenRefreshView,
)

api_urlpatterns = [
    # JWT token endpoints
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    # Basic endpoints
    path('ping/', ping, name='ping'),
    path('test-db/', test_db_connection, name='test_db_connection'),
    path('migrate/', run_migrations, name='run_migrations'),
    
    # User endpoints
    path('users/', UserListCreateView.as_view(), name='user_list_create'),
    path('users/<int:pk>/', UserDetailView.as_view(), name='user_detail'),
    path('users/search/', search_users, name='search_users'),
    
    # Study Group endpoints
    path('groups/', StudyGroupListCreateView.as_view(), name='group_list_create'),
    path('groups/<int:group_id>/', StudyGroupDetailView.as_view(), name='group_detail'),
    path('groups/<int:group_id>/members/', group_members, name='group_members'),
    path('groups/<int:group_id>/join/', join_group, name='join_group'),
    path('groups/<int:group_id>/leave/', leave_group, name='leave_group'),
    path('groups/<int:group_id>/membership/', check_membership, name='check_membership'),
    path('groups/<int:group_id>/members/<int:member_id>/promote/', promote_member, name='promote_member'),
    path('groups/<int:group_id>/members/<int:member_id>/demote/', demote_member, name='demote_member'),
    path('groups/<int:group_id>/members/<int:member_id>/', update_member_role, name='update_member_role'),
    
    # Group Member endpoints
    path('group-members/', GroupMemberListCreateView.as_view(), name='group_member_list_create'),
    path('group-members/<int:pk>/', GroupMemberDetailView.as_view(), name='group_member_detail'),
    
    # Facility endpoints
    path('facilities/', FacilityListCreateView.as_view(), name='facility_list_create'),
    path('facilities/<int:facility_id>/', FacilityDetailView.as_view(), name='facility_detail'),
    path('facilities/available/', available_facilities, name='available_facilities'),
    path('facilities/<int:facility_id>/feedback/', facility_feedback, name='facility_feedback'),
    
    # Booking endpoints
    path('bookings/', BookingListCreateView.as_view(), name='booking_list_create'),
    path('bookings/<int:booking_id>/', BookingDetailView.as_view(), name='booking_detail'),
    path('bookings/<int:booking_id>/status/', update_booking_status, name='update_booking_status'),
    path('bookings/admin/all/', admin_all_bookings, name='admin_all_bookings'),
    path('users/<int:user_id>/bookings/', user_bookings, name='user_bookings'),
    
    # Notification endpoints
    path('notifications/', NotificationListCreateView.as_view(), name='notification_list_create'),
    path('notifications/<int:notification_id>/', NotificationDetailView.as_view(), name='notification_detail'),
    path('notifications/<int:notification_id>/read/', mark_notification_read, name='mark_notification_read'),
    path('users/<int:user_id>/notifications/', user_notifications, name='user_notifications'),
    
    # Audit Log endpoints
    path('audit-logs/', AuditLogListView.as_view(), name='audit_log_list'),
    
    # Feedback endpoints
    path('feedback/', FeedbackListCreateView.as_view(), name='feedback_list_create'),
    path('feedback/<int:feedback_id>/', FeedbackDetailView.as_view(), name='feedback_detail'),
]

urlpatterns = [
    path('api/', include(api_urlpatterns)),
    path('api/dashboard/', include('dashboard.urls')),
]

# Serve static files during development
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
