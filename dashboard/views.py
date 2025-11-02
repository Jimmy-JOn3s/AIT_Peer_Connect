from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Count, Q, Avg
from django.utils import timezone
from datetime import datetime, timedelta
from django.conf import settings
from authentication.models import User
from groups.models import StudyGroup, GroupMember
from bookings.models import Booking
from facilities.models import Facility
from notifications.models import Notification
from core.models import Feedback
from bookings.serializers import BookingSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_dashboard_stats(request):
    """
    Get comprehensive dashboard statistics for the authenticated user
    """
    user = request.user
    current_time = timezone.now()
    
    # Basic user stats
    user_stats = {
        'user_info': {
            'username': user.username,
            'email': user.email,
            'role': user.role,
            'program_department': user.program_department,
            'academic_interests': user.academic_interests,
            'member_since': user.created_at.strftime('%Y-%m-%d'),
        }
    }
    
    # Group statistics
    user_groups = GroupMember.objects.filter(user=user)
    groups_created = StudyGroup.objects.filter(created_by=user)
    
    group_stats = {
        'total_groups_joined': user_groups.count(),
        'groups_as_member': user_groups.filter(role_in_group='member').count(),
        'groups_as_admin': user_groups.filter(role_in_group='admin').count(),
        'groups_as_mentor': user_groups.filter(role_in_group='mentor').count(),
        'groups_created': groups_created.count(),
        'recent_groups': [
            {
                'name': group.group.name,
                'role': group.role_in_group,
                'joined_date': group.created_at.strftime('%Y-%m-%d'),
                'subject_tags': group.group.subject_tags.split(',') if group.group.subject_tags else []
            }
            for group in user_groups.order_by('-created_at')[:3]
        ]
    }
    
    # Booking statistics
    user_bookings = Booking.objects.filter(user=user)
    upcoming_bookings = user_bookings.filter(
        start_time__gte=current_time,
        status__in=['pending', 'confirmed']
    )
    past_bookings = user_bookings.filter(
        end_time__lt=current_time
    )
    
    # Current week bookings
    week_start = current_time - timedelta(days=current_time.weekday())
    week_end = week_start + timedelta(days=7)
    this_week_bookings = user_bookings.filter(
        start_time__gte=week_start,
        start_time__lt=week_end
    )
    
    booking_stats = {
        'total_bookings': user_bookings.count(),
        'upcoming_bookings': upcoming_bookings.count(),
        'past_bookings': past_bookings.count(),
        'this_week_bookings': this_week_bookings.count(),
        'pending_bookings': user_bookings.filter(status='pending').count(),
        'confirmed_bookings': user_bookings.filter(status='confirmed').count(),
        'cancelled_bookings': user_bookings.filter(status='cancelled').count(),
        'completed_bookings': user_bookings.filter(status='completed').count(),
    }
    
    # Recent and upcoming bookings details
    recent_bookings = user_bookings.order_by('-created_at')[:5]
    upcoming_bookings_list = upcoming_bookings.order_by('start_time')[:5]
    
    booking_details = {
        'recent_bookings': [
            {
                'id': booking.booking_id,
                'facility_name': booking.facility.name,
                'facility_type': booking.facility.type,
                'group_name': booking.group.name,
                'start_time': booking.start_time.strftime('%Y-%m-%d %H:%M'),
                'end_time': booking.end_time.strftime('%Y-%m-%d %H:%M'),
                'status': booking.status,
                'created_at': booking.created_at.strftime('%Y-%m-%d %H:%M')
            }
            for booking in recent_bookings
        ],
        'upcoming_bookings': [
            {
                'id': booking.booking_id,
                'facility_name': booking.facility.name,
                'facility_type': booking.facility.type,
                'facility_location': booking.facility.location,
                'group_name': booking.group.name,
                'start_time': booking.start_time.strftime('%Y-%m-%d %H:%M'),
                'end_time': booking.end_time.strftime('%Y-%m-%d %H:%M'),
                'status': booking.status,
                'days_until': (booking.start_time.date() - current_time.date()).days
            }
            for booking in upcoming_bookings_list
        ]
    }
    
    # Feedback statistics
    user_feedback = Feedback.objects.filter(user=user)
    feedback_stats = {
        'total_feedback_given': user_feedback.count(),
        'average_rating_given': user_feedback.aggregate(avg_rating=Avg('rating'))['avg_rating'] or 0,
    }
    
    # Notification statistics
    user_notifications = Notification.objects.filter(user=user)
    notification_stats = {
        'total_notifications': user_notifications.count(),
        'unread_notifications': user_notifications.filter(is_read=False).count(),
        'recent_notifications': [
            {
                'message': notification.message,
                'is_read': notification.is_read,
                'created_at': notification.created_at.strftime('%Y-%m-%d %H:%M')
            }
            for notification in user_notifications.order_by('-created_at')[:5]
        ]
    }
    
    # Activity summary (last 30 days)
    thirty_days_ago = current_time - timedelta(days=30)
    recent_activity = {
        'bookings_last_30_days': user_bookings.filter(created_at__gte=thirty_days_ago).count(),
        'groups_joined_last_30_days': user_groups.filter(created_at__gte=thirty_days_ago).count(),
        'feedback_given_last_30_days': user_feedback.filter(created_at__gte=thirty_days_ago).count(),
    }
    
    # Facility usage statistics
    facility_usage = user_bookings.values(
        'facility__name', 'facility__type'
    ).annotate(
        booking_count=Count('booking_id')
    ).order_by('-booking_count')[:5]
    
    facility_stats = {
        'most_used_facilities': [
            {
                'facility_name': item['facility__name'],
                'facility_type': item['facility__type'],
                'booking_count': item['booking_count']
            }
            for item in facility_usage
        ]
    }
    
    return Response({
        'user_stats': user_stats,
        'group_stats': group_stats,
        'booking_stats': booking_stats,
        'booking_details': booking_details,
        'feedback_stats': feedback_stats,
        'notification_stats': notification_stats,
        'recent_activity': recent_activity,
        'facility_stats': facility_stats,
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_quick_stats(request):
    """
    Get quick stats for dashboard cards/widgets
    """
    user = request.user
    current_time = timezone.now()
    
    # Quick counts
    total_groups = GroupMember.objects.filter(user=user).count()
    total_bookings = Booking.objects.filter(user=user).count()
    upcoming_bookings = Booking.objects.filter(
        user=user,
        start_time__gte=current_time,
        status__in=['pending', 'confirmed']
    ).count()
    unread_notifications = Notification.objects.filter(
        user=user,
        is_read=False
    ).count()
    
    return Response({
        'total_groups': total_groups,
        'total_bookings': total_bookings,
        'upcoming_bookings': upcoming_bookings,
        'unread_notifications': unread_notifications,
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def system_overview(request):
    """
    Get system-wide statistics for admin dashboard or general overview
    """
    if request.user.role != 'admin':
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    # System-wide statistics
    total_users = User.objects.count()
    total_groups = StudyGroup.objects.count()
    total_facilities = Facility.objects.count()
    total_bookings = Booking.objects.count()
    
    # Recent activity (last 7 days)
    week_ago = timezone.now() - timedelta(days=7)
    recent_users = User.objects.filter(created_at__gte=week_ago).count()
    recent_groups = StudyGroup.objects.filter(created_at__gte=week_ago).count()
    recent_bookings = Booking.objects.filter(created_at__gte=week_ago).count()
    
    # Booking status distribution
    booking_status_counts = Booking.objects.values('status').annotate(
        count=Count('booking_id')
    )
    
    return Response({
        'system_totals': {
            'total_users': total_users,
            'total_groups': total_groups,
            'total_facilities': total_facilities,
            'total_bookings': total_bookings,
        },
        'recent_activity': {
            'new_users_this_week': recent_users,
            'new_groups_this_week': recent_groups,
            'new_bookings_this_week': recent_bookings,
        },
        'booking_status_distribution': {
            item['status']: item['count'] 
            for item in booking_status_counts
        }
    }, status=status.HTTP_200_OK)
