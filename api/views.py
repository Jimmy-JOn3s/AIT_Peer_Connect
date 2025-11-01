from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404
from django.db import connection
from django.db.models import Avg
from django.core.management import call_command
from django.core.management.base import CommandError

from .models import User, StudyGroup, GroupMember, Facility, Booking, Notification, AuditLog, Feedback
from .serializers import (
    UserSerializer, UserListSerializer, StudyGroupSerializer, GroupMemberSerializer,
    FacilitySerializer, BookingSerializer, BookingListSerializer, NotificationSerializer,
    AuditLogSerializer, FeedbackSerializer
)


@api_view(['GET'])
@permission_classes([AllowAny])
@api_view(['GET'])
def ping(request):
    """Test API endpoint"""
    return Response({"message": "pong"})


@api_view(['GET'])
def test_db_connection(request):
    """Test database connection"""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"message": "Database connection successful!"})
    except Exception as e:
        return Response(
            {"error": f"Database connection failed: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
def run_migrations(request):
    """Run Django migrations"""
    try:
        call_command('makemigrations')
        call_command('migrate')
        return Response({"message": "Migrations completed successfully!"})
    except CommandError as e:
        return Response(
            {"error": f"Migration failed: {str(e)}"}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# User Views
class UserListCreateView(generics.ListCreateAPIView):
    """List all users or create a new user"""
    queryset = User.objects.all()
    def get_permissions(self):
        # Allow anyone to create a user (signup). Listing users requires authentication.
        if self.request.method == 'POST':
            return [AllowAny()]
        return super().get_permissions()

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return UserListSerializer
        return UserSerializer


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a user"""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    lookup_field = 'pk'


@api_view(['GET'])
def search_users(request):
    """Search users by username, email, first_name, or last_name"""
    search_term = request.GET.get('q', '')
    if not search_term:
        return Response({"error": "Search term 'q' is required"}, status=status.HTTP_400_BAD_REQUEST)
    
    users = User.objects.filter(
        username__icontains=search_term
    ) | User.objects.filter(
        email__icontains=search_term
    ) | User.objects.filter(
        first_name__icontains=search_term
    ) | User.objects.filter(
        last_name__icontains=search_term
    )
    
    serializer = UserListSerializer(users, many=True)
    return Response({
        "users": serializer.data,
        "count": len(serializer.data),
        "search_term": search_term
    })


# Study Group Views
class StudyGroupListCreateView(generics.ListCreateAPIView):
    """List all study groups or create a new study group"""
    queryset = StudyGroup.objects.all()
    serializer_class = StudyGroupSerializer
    
    def get_permissions(self):
        # Allow unauthenticated users to list groups, but require authentication to create
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return super().get_permissions()

    def perform_create(self, serializer):
        # Set the creator based on the authenticated user (from JWT/auth middleware)
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
        
        # Save the group with the creator
        group = serializer.save(created_by=user)
        
        # Automatically add the creator as an admin member of the group
        from .models import GroupMember
        GroupMember.objects.create(
            user=user,
            group=group,
            role_in_group='admin'  # Creator gets admin role
        )


class StudyGroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a study group"""
    queryset = StudyGroup.objects.all()
    serializer_class = StudyGroupSerializer
    lookup_field = 'group_id'
    
    def get_permissions(self):
        # Allow anyone to retrieve group details, but require authentication for update/delete
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated()]
        return super().get_permissions()
    
    def update(self, request, *args, **kwargs):
        group = self.get_object()
        user = getattr(request, 'user', None)
        
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
            
        if group.created_by != user:
            raise PermissionDenied("You can only edit groups that you created.")
            
        return super().update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        group = self.get_object()
        user = getattr(request, 'user', None)
        
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
            
        if group.created_by != user:
            raise PermissionDenied("You can only delete groups that you created.")
            
        return super().destroy(request, *args, **kwargs)


# Group Member Views
class GroupMemberListCreateView(generics.ListCreateAPIView):
    """List all group members or add a member to a group"""
    queryset = GroupMember.objects.all()
    serializer_class = GroupMemberSerializer


class GroupMemberDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or remove a group member"""
    queryset = GroupMember.objects.all()
    serializer_class = GroupMemberSerializer


@api_view(['GET'])
def group_members(request, group_id):
    """Get all members of a specific group"""
    group = get_object_or_404(StudyGroup, group_id=group_id)
    members = GroupMember.objects.filter(group=group)
    serializer = GroupMemberSerializer(members, many=True)
    return Response({
        "group": group.name,
        "members": serializer.data,
        "count": len(serializer.data)
    })


# Facility Views
class FacilityListCreateView(generics.ListCreateAPIView):
    """List all facilities or create a new facility"""
    queryset = Facility.objects.all()
    serializer_class = FacilitySerializer


class FacilityDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a facility"""
    queryset = Facility.objects.all()
    serializer_class = FacilitySerializer
    lookup_field = 'facility_id'


@api_view(['GET'])
def available_facilities(request):
    """Get facilities that are currently available"""
    from django.utils import timezone
    now = timezone.now()
    
    # Get facilities that don't have active bookings
    facilities = Facility.objects.exclude(
        booking__start_time__lte=now,
        booking__end_time__gte=now,
        booking__status__in=['confirmed', 'pending']
    ).distinct()
    
    serializer = FacilitySerializer(facilities, many=True)
    return Response({
        "available_facilities": serializer.data,
        "count": len(serializer.data),
        "timestamp": now
    })


# Booking Views
class BookingListCreateView(generics.ListCreateAPIView):
    """List all bookings or create a new booking"""
    queryset = Booking.objects.all()
    
    def get_serializer_class(self):
        if self.request.method == 'GET':
            return BookingListSerializer
        return BookingSerializer


class BookingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a booking"""
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    lookup_field = 'booking_id'


@api_view(['GET'])
def user_bookings(request, user_id):
    """Get all bookings for a specific user"""
    user = get_object_or_404(User, id=user_id)
    bookings = Booking.objects.filter(user=user)
    serializer = BookingListSerializer(bookings, many=True)
    return Response({
        "user": user.username,
        "bookings": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['PATCH'])
def update_booking_status(request, booking_id):
    """Update booking status"""
    booking = get_object_or_404(Booking, booking_id=booking_id)
    new_status = request.data.get('status')
    
    if new_status not in ['pending', 'confirmed', 'cancelled', 'completed']:
        return Response(
            {"error": "Invalid status. Must be one of: pending, confirmed, cancelled, completed"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    booking.status = new_status
    booking.save()
    
    serializer = BookingSerializer(booking)
    return Response(serializer.data)


# Notification Views
class NotificationListCreateView(generics.ListCreateAPIView):
    """List all notifications or create a new notification"""
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer


class NotificationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a notification"""
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    lookup_field = 'notification_id'


@api_view(['GET'])
def user_notifications(request, user_id):
    """Get all notifications for a specific user"""
    user = get_object_or_404(User, id=user_id)
    notifications = Notification.objects.filter(user=user)
    serializer = NotificationSerializer(notifications, many=True)
    return Response({
        "user": user.username,
        "notifications": serializer.data,
        "count": len(serializer.data),
        "unread_count": notifications.filter(is_read=False).count()
    })


@api_view(['PATCH'])
def mark_notification_read(request, notification_id):
    """Mark a notification as read"""
    notification = get_object_or_404(Notification, notification_id=notification_id)
    notification.is_read = True
    notification.save()
    
    serializer = NotificationSerializer(notification)
    return Response(serializer.data)


# Audit Log Views
class AuditLogListView(generics.ListAPIView):
    """List all audit logs"""
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer


# Feedback Views
class FeedbackListCreateView(generics.ListCreateAPIView):
    """List all feedback or create new feedback"""
    queryset = Feedback.objects.all()
    serializer_class = FeedbackSerializer


class FeedbackDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete feedback"""
    queryset = Feedback.objects.all()
    serializer_class = FeedbackSerializer
    lookup_field = 'feedback_id'


@api_view(['GET'])
def facility_feedback(request, facility_id):
    """Get all feedback for a specific facility"""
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
