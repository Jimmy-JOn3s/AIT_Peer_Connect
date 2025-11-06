from rest_framework import serializers
from .models import AuditLog, Feedback
import json


class AuditLogSerializer(serializers.ModelSerializer):
    """Serializer for AuditLog model with comprehensive audit information"""
    user_username = serializers.CharField(source='user.username', read_only=True, allow_null=True)
    user_email = serializers.CharField(source='user.email', read_only=True, allow_null=True)
    action_type_display = serializers.CharField(source='get_action_type_display', read_only=True)
    request_data_json = serializers.SerializerMethodField()
    
    class Meta:
        model = AuditLog
        fields = [
            'log_id', 
            'user', 
            'user_username', 
            'user_email',
            'action_type',
            'action_type_display',
            'endpoint',
            'request_method',
            'ip_address',
            'user_agent',
            'resource_type',
            'resource_id',
            'description',
            'request_data',
            'request_data_json',
            'response_status',
            'is_success',
            'error_message',
            'timestamp', 
            'created_at', 
            'updated_at'
        ]
        read_only_fields = [
            'log_id', 'timestamp', 'created_at', 'updated_at',
            'user_username', 'user_email', 'action_type_display', 'request_data_json'
        ]
    
    def get_request_data_json(self, obj):
        """Parse request_data JSON for easier consumption"""
        if obj.request_data:
            try:
                return json.loads(obj.request_data)
            except json.JSONDecodeError:
                return None
        return None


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