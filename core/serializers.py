from rest_framework import serializers
from .models import AuditLog, Feedback


class AuditLogSerializer(serializers.ModelSerializer):
    """Serializer for AuditLog model"""
    user_username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = AuditLog
        fields = [
            'log_id', 'user', 'user_username', 'action_type', 
            'timestamp', 'created_at', 'updated_at'
        ]
        read_only_fields = ['log_id', 'timestamp', 'created_at', 'updated_at']


class FeedbackSerializer(serializers.ModelSerializer):
    """Serializer for Feedback model"""
    user_username = serializers.CharField(source='user.username', read_only=True)
    booking_info = serializers.CharField(source='booking.__str__', read_only=True)
    
    class Meta:
        model = Feedback
        fields = [
            'feedback_id', 'booking', 'booking_info', 'user', 'user_username',
            'rating', 'comments', 'created_at', 'updated_at'
        ]
        read_only_fields = ['feedback_id', 'created_at', 'updated_at']