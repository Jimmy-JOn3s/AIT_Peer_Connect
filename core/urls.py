from django.urls import path
from .views import (
    AuditLogListView, FeedbackListCreateView, FeedbackDetailView, facility_feedback
)

urlpatterns = [
    # Audit Log endpoints
    path('audit-logs/', AuditLogListView.as_view(), name='audit_log_list'),
    
    # Feedback endpoints
    path('feedback/', FeedbackListCreateView.as_view(), name='feedback_list_create'),
    path('feedback/<int:feedback_id>/', FeedbackDetailView.as_view(), name='feedback_detail'),
    path('facilities/<int:facility_id>/feedback/', facility_feedback, name='facility_feedback'),
]