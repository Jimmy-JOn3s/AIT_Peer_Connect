from rest_framework import generics, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from django.shortcuts import get_object_or_404
from django.db.models import Avg, Q
from django_filters.rest_framework import DjangoFilterBackend, FilterSet, CharFilter, DateTimeFilter, BooleanFilter
from .models import AuditLog, Feedback
from .serializers import AuditLogSerializer, FeedbackSerializer
from .permissions import IsAdminUser


class AuditLogPagination(PageNumberPagination):
    """Custom pagination for audit logs"""
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 1000


class AuditLogFilter(FilterSet):
    """Custom filter for audit logs with advanced filtering options"""
    user_id = CharFilter(field_name='user__id', lookup_expr='exact')
    username = CharFilter(field_name='user__username', lookup_expr='icontains')
    email = CharFilter(field_name='user__email', lookup_expr='icontains')
    action_type = CharFilter(field_name='action_type', lookup_expr='exact')
    request_method = CharFilter(field_name='request_method', lookup_expr='exact')
    endpoint = CharFilter(field_name='endpoint', lookup_expr='icontains')
    resource_type = CharFilter(field_name='resource_type', lookup_expr='icontains')
    resource_id = CharFilter(field_name='resource_id', lookup_expr='exact')
    ip_address = CharFilter(field_name='ip_address', lookup_expr='exact')
    is_success = BooleanFilter(field_name='is_success')
    response_status = CharFilter(field_name='response_status', lookup_expr='exact')
    
    # Date range filters
    timestamp_after = DateTimeFilter(field_name='timestamp', lookup_expr='gte')
    timestamp_before = DateTimeFilter(field_name='timestamp', lookup_expr='lte')
    date_from = DateTimeFilter(field_name='timestamp__date', lookup_expr='gte')
    date_to = DateTimeFilter(field_name='timestamp__date', lookup_expr='lte')
    
    class Meta:
        model = AuditLog
        fields = [
            'user_id', 'username', 'email', 'action_type', 
            'request_method', 'endpoint', 'resource_type', 'resource_id',
            'ip_address', 'is_success', 'response_status',
            'timestamp_after', 'timestamp_before', 'date_from', 'date_to'
        ]


class AuditLogListView(generics.ListAPIView):
    """
    List audit logs with comprehensive filtering, searching, and pagination.
    Admin only access.
    
    Query parameters:
    - user_id: Filter by user ID
    - username: Filter by username (case-insensitive partial match)
    - email: Filter by email (case-insensitive partial match)
    - action_type: Filter by exact action type
    - request_method: Filter by HTTP method (GET, POST, etc.)
    - endpoint: Filter by endpoint (partial match)
    - resource_type: Filter by resource type (partial match)
    - resource_id: Filter by exact resource ID
    - ip_address: Filter by IP address
    - is_success: Filter by success status (true/false)
    - response_status: Filter by HTTP response status code
    - timestamp_after: Filter logs after this datetime
    - timestamp_before: Filter logs before this datetime
    - date_from: Filter logs from this date
    - date_to: Filter logs to this date
    - search: Search across endpoint, description, user_agent
    - ordering: Order by fields (prefix with - for descending)
    - page: Page number
    - page_size: Number of results per page (max 1000)
    """
    queryset = AuditLog.objects.select_related('user').all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsAdminUser]
    pagination_class = AuditLogPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = AuditLogFilter
    
    # Search across these fields
    search_fields = [
        'endpoint', 
        'description', 
        'user_agent', 
        'user__username', 
        'user__email',
        'resource_type',
        'resource_id',
        'error_message'
    ]
    
    # Allow ordering by these fields
    ordering_fields = [
        'timestamp', 
        'action_type', 
        'request_method', 
        'response_status',
        'is_success',
        'user__username'
    ]
    ordering = ['-timestamp']  # Default ordering


@api_view(['GET'])
@permission_classes([IsAdminUser])
def audit_log_stats(request):
    """
    Get statistics about audit logs.
    Admin only.
    
    Returns:
    - Total logs count
    - Success/failure counts
    - Logs by action type
    - Logs by user
    - Recent activity
    """
    from django.db.models import Count
    from datetime import timedelta
    from django.utils import timezone
    
    total_logs = AuditLog.objects.count()
    success_count = AuditLog.objects.filter(is_success=True).count()
    failure_count = AuditLog.objects.filter(is_success=False).count()
    
    # Logs by action type
    logs_by_action = AuditLog.objects.values('action_type').annotate(
        count=Count('log_id')
    ).order_by('-count')[:10]
    
    # Logs by user (top 10)
    logs_by_user = AuditLog.objects.filter(user__isnull=False).values(
        'user__username', 'user__email'
    ).annotate(
        count=Count('log_id')
    ).order_by('-count')[:10]
    
    # Recent activity (last 24 hours)
    last_24h = timezone.now() - timedelta(hours=24)
    recent_activity = AuditLog.objects.filter(
        timestamp__gte=last_24h
    ).count()
    
    # Failed requests in last 24 hours
    recent_failures = AuditLog.objects.filter(
        timestamp__gte=last_24h,
        is_success=False
    ).count()
    
    return Response({
        'total_logs': total_logs,
        'success_count': success_count,
        'failure_count': failure_count,
        'success_rate': round((success_count / total_logs * 100) if total_logs > 0 else 0, 2),
        'logs_by_action_type': list(logs_by_action),
        'logs_by_user': list(logs_by_user),
        'last_24h_activity': recent_activity,
        'last_24h_failures': recent_failures,
    })


class FeedbackListCreateView(generics.ListCreateAPIView):
    """List all feedback or create new feedback"""
    queryset = Feedback.objects.all()
    serializer_class = FeedbackSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Users can only see their own feedback unless admin
        if self.request.user.role == 'admin':
            return Feedback.objects.all()
        return Feedback.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class FeedbackDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete feedback"""
    serializer_class = FeedbackSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'feedback_id'

    def get_queryset(self):
        # Users can only access their own feedback unless admin
        if self.request.user.role == 'admin':
            return Feedback.objects.all()
        return Feedback.objects.filter(user=self.request.user)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def facility_feedback(request, facility_id):
    """Get all feedback for a specific facility"""
    from facilities.models import Facility
    
    facility = get_object_or_404(Facility, facility_id=facility_id)
    feedback = Feedback.objects.filter(booking__facility=facility)
    serializer = FeedbackSerializer(feedback, many=True)
    
    # Calculate average rating
    avg_rating = feedback.aggregate(
        avg_rating=Avg('rating')
    )['avg_rating'] or 0
    
    return Response({
        "facility": facility.name,
        "feedback": serializer.data,
        "count": len(serializer.data),
        "average_rating": round(avg_rating, 2)
    })