from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from .models import Notification
from .serializers import NotificationSerializer


class NotificationListCreateView(generics.ListCreateAPIView):
    """List all notifications or create a new notification"""
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Users can only see their own notifications
        return Notification.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class NotificationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a notification"""
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'notification_id'

    def get_queryset(self):
        # Users can only access their own notifications
        return Notification.objects.filter(user=self.request.user)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_notifications(request, user_id=None):
    """Get notifications for a specific user or current user"""
    if user_id and request.user.role != 'admin' and request.user.id != user_id:
        return Response(
            {"error": "You can only view your own notifications."},
            status=status.HTTP_403_FORBIDDEN
        )
    
    user_id = user_id or request.user.id
    notifications = Notification.objects.filter(user_id=user_id).order_by('-created_at')
    serializer = NotificationSerializer(notifications, many=True)
    
    return Response({
        "notifications": serializer.data,
        "count": len(serializer.data),
        "unread_count": notifications.filter(is_read=False).count()
    })


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notification_id):
    """Mark a notification as read"""
    try:
        notification = get_object_or_404(
            Notification, 
            notification_id=notification_id,
            user=request.user
        )
        
        notification.is_read = True
        notification.save()
        
        serializer = NotificationSerializer(notification)
        return Response({
            "message": "Notification marked as read",
            "notification": serializer.data
        })
        
    except Exception as e:
        return Response(
            {"error": f"Failed to mark notification as read: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )