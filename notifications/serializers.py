from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Serializer for Notification model"""
    user_username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = Notification
        fields = [
            'notification_id', 'user', 'user_username', 'message', 
            'is_read', 'created_at', 'updated_at'
        ]
        read_only_fields = ['notification_id', 'created_at', 'updated_at']