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


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def join_group(request, group_id):
    """Allow a user to join a study group"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if user is already a member
        if GroupMember.objects.filter(user=user, group=group).exists():
            return Response(
                {"error": "You are already a member of this group."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create the group membership
        membership = GroupMember.objects.create(
            user=user,
            group=group,
            role_in_group='member'  # Default role for joining users
        )
        
        # Create notification for group creator
        Notification.objects.create(
            user=group.created_by,
            message=f"{user.username} has joined your group '{group.name}'"
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully joined group '{group.name}'",
            "membership": serializer.data
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to join group: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def leave_group(request, group_id):
    """Allow a user to leave a study group"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if user is a member
        try:
            membership = GroupMember.objects.get(user=user, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "You are not a member of this group."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if user is the group creator and the only admin
        is_creator = group.created_by == user
        admin_count = GroupMember.objects.filter(group=group, role_in_group='admin').count()
        
        if is_creator and admin_count == 1:
            # Creator is leaving and is the only admin - need to handle this case
            other_members = GroupMember.objects.filter(group=group).exclude(user=user)
            if other_members.exists():
                # Promote the oldest member to admin
                new_admin = other_members.first()
                new_admin.role_in_group = 'admin'
                new_admin.save()
                
                # Notify the new admin
                Notification.objects.create(
                    user=new_admin.user,
                    message=f"You have been promoted to admin of group '{group.name}' as the creator has left."
                )
        
        # Remove the membership
        membership.delete()
        
        # Create notification for group creator (if not the one leaving)
        if group.created_by != user:
            Notification.objects.create(
                user=group.created_by,
                message=f"{user.username} has left your group '{group.name}'"
            )
        
        return Response({
            "message": f"Successfully left group '{group.name}'"
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to leave group: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_membership(request, group_id):
    """Check if current user is a member of a specific group"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        try:
            membership = GroupMember.objects.get(user=user, group=group)
            serializer = GroupMemberSerializer(membership)
            return Response({
                "is_member": True,
                "membership": serializer.data
            })
        except GroupMember.DoesNotExist:
            return Response({
                "is_member": False,
                "membership": None
            })
            
    except Exception as e:
        return Response(
            {"error": f"Failed to check membership: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def promote_member(request, group_id, member_id):
    """Promote a group member from 'member' to 'mentor'"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if current user has permission to manage members
        # Must be admin user or group creator
        if not (user.role == 'admin' or group.created_by == user):
            return Response(
                {"error": "You don't have permission to manage group members."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the member to promote
        try:
            membership = GroupMember.objects.get(id=member_id, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "Member not found in this group."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check if member can be promoted
        if membership.role_in_group != 'member':
            return Response(
                {"error": f"Cannot promote {membership.user.username}. Only regular members can be promoted to mentor."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Promote the member
        membership.role_in_group = 'mentor'
        membership.save()
        
        # Create notification for the promoted user
        Notification.objects.create(
            user=membership.user,
            message=f"You have been promoted to mentor in group '{group.name}'"
        )
        
        # Create audit log
        AuditLog.objects.create(
            user=user,
            action_type='promote_member'
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully promoted {membership.user.username} to mentor.",
            "membership": serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to promote member: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def demote_member(request, group_id, member_id):
    """Demote a group member from 'mentor' to 'member'"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if current user has permission to manage members
        # Must be admin user or group creator
        if not (user.role == 'admin' or group.created_by == user):
            return Response(
                {"error": "You don't have permission to manage group members."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the member to demote
        try:
            membership = GroupMember.objects.get(id=member_id, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "Member not found in this group."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check if member can be demoted
        if membership.role_in_group != 'mentor':
            return Response(
                {"error": f"Cannot demote {membership.user.username}. Only mentors can be demoted to regular member."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Demote the member
        membership.role_in_group = 'member'
        membership.save()
        
        # Create notification for the demoted user
        Notification.objects.create(
            user=membership.user,
            message=f"Your role has been changed to member in group '{group.name}'"
        )
        
        # Create audit log
        AuditLog.objects.create(
            user=user,
            action_type='demote_member'
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully demoted {membership.user.username} to regular member.",
            "membership": serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to demote member: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_member_role(request, group_id, member_id):
    """Update a group member's role (generic endpoint for role changes)"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if current user has permission to manage members
        # Must be admin user or group creator
        if not (user.role == 'admin' or group.created_by == user):
            return Response(
                {"error": "You don't have permission to manage group members."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the member to update
        try:
            membership = GroupMember.objects.get(id=member_id, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "Member not found in this group."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get the new role from request
        new_role = request.data.get('role_in_group')
        if not new_role:
            return Response(
                {"error": "role_in_group field is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate the new role
        valid_roles = ['member', 'mentor']  # Don't allow promoting to admin
        if new_role not in valid_roles:
            return Response(
                {"error": f"Invalid role. Must be one of: {', '.join(valid_roles)}"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Don't allow demoting admins
        if membership.role_in_group == 'admin':
            return Response(
                {"error": "Cannot change role of group admin."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        old_role = membership.role_in_group
        
        # Update the role
        membership.role_in_group = new_role
        membership.save()
        
        # Create notification for the user
        role_display = {'member': 'member', 'mentor': 'mentor'}
        Notification.objects.create(
            user=membership.user,
            message=f"Your role has been changed to {role_display[new_role]} in group '{group.name}'"
        )
        
        # Create audit log
        action_type = 'promote_member' if new_role == 'mentor' else 'demote_member'
        AuditLog.objects.create(
            user=user,
            action_type=action_type
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully updated {membership.user.username}'s role to {role_display[new_role]}.",
            "membership": serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to update member role: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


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
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.request.method == 'GET':
            return BookingListSerializer
        return BookingSerializer
    
    def perform_create(self, serializer):
        # Set the user based on the authenticated user
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
        
        # Validate that user has admin or mentor role in the selected group
        group = serializer.validated_data.get('group')
        if group:
            try:
                membership = GroupMember.objects.get(user=user, group=group)
                if membership.role_in_group not in ['admin', 'mentor']:
                    raise PermissionDenied("You must be an admin or mentor of the group to book facilities for it.")
            except GroupMember.DoesNotExist:
                raise PermissionDenied("You must be a member of the group to book facilities for it.")
        
        # Save the booking with the authenticated user
        booking = serializer.save(user=user)
        
        # Create notification for facility booking
        Notification.objects.create(
            user=user,
            message=f"Your booking for {booking.facility.name} has been created for group '{booking.group.name}' and is pending approval."
        )


class BookingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a booking"""
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    lookup_field = 'booking_id'
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        # Users can only see their own bookings (unless admin)
        user = self.request.user
        if user.role == 'admin':
            return Booking.objects.all()
        return Booking.objects.filter(user=user)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_bookings(request, user_id):
    """Get all bookings for a specific user"""
    # Users can only see their own bookings (unless admin)
    requested_user = get_object_or_404(User, id=user_id)
    current_user = request.user
    
    if current_user.role != 'admin' and current_user.id != user_id:
        raise PermissionDenied("You can only view your own bookings.")
    
    bookings = Booking.objects.filter(user=requested_user).order_by('-created_at')
    serializer = BookingListSerializer(bookings, many=True)
    return Response({
        "user": requested_user.username,
        "bookings": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_all_bookings(request):
    """Admin endpoint to view all bookings with filtering options"""
    # Only admin users can access this endpoint
    if request.user.role != 'admin':
        raise PermissionDenied("Only admin users can access all bookings.")
    
    # Get query parameters for filtering
    status_filter = request.GET.get('status', None)
    facility_id = request.GET.get('facility_id', None)
    group_id = request.GET.get('group_id', None)
    user_id = request.GET.get('user_id', None)
    from_date = request.GET.get('from_date', None)
    to_date = request.GET.get('to_date', None)
    
    # Start with all bookings
    queryset = Booking.objects.all().order_by('-created_at')
    
    # Apply filters
    if status_filter:
        queryset = queryset.filter(status=status_filter)
    if facility_id:
        queryset = queryset.filter(facility_id=facility_id)
    if group_id:
        queryset = queryset.filter(group_id=group_id)
    if user_id:
        queryset = queryset.filter(user_id=user_id)
    if from_date:
        from django.utils.dateparse import parse_date
        date_obj = parse_date(from_date)
        if date_obj:
            queryset = queryset.filter(start_time__date__gte=date_obj)
    if to_date:
        from django.utils.dateparse import parse_date
        date_obj = parse_date(to_date)
        if date_obj:
            queryset = queryset.filter(start_time__date__lte=date_obj)
    
    serializer = BookingListSerializer(queryset, many=True)
    return Response({
        "bookings": serializer.data,
        "count": queryset.count(),
        "filters_applied": {
            "status": status_filter,
            "facility_id": facility_id,
            "group_id": group_id,
            "user_id": user_id,
            "from_date": from_date,
            "to_date": to_date
        }
    })


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_booking_status(request, booking_id):
    """Update booking status"""
    booking = get_object_or_404(Booking, booking_id=booking_id)
    current_user = request.user
    new_status = request.data.get('status')
    
    # Users can only cancel their own bookings, admins can update any status
    if current_user.role != 'admin':
        if booking.user != current_user:
            raise PermissionDenied("You can only update your own bookings.")
        if new_status not in ['cancelled']:
            raise PermissionDenied("Users can only cancel their bookings.")
    
    if new_status not in ['pending', 'confirmed', 'cancelled', 'completed']:
        return Response(
            {"error": "Invalid status. Must be one of: pending, confirmed, cancelled, completed"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Check if booking can be cancelled
    if new_status == 'cancelled':
        from django.utils import timezone
        now = timezone.now()
        if booking.start_time < now:
            return Response(
                {"error": "Cannot cancel bookings that have already started."},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    old_status = booking.status
    booking.status = new_status
    booking.save()
    
    # Create notification for status change
    if old_status != new_status:
        Notification.objects.create(
            user=booking.user,
            message=f"Your booking for {booking.facility.name} status has changed from {old_status} to {new_status}."
        )
    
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



from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
