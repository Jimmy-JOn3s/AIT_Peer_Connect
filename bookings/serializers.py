from rest_framework import serializers
from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    """Serializer for Booking model"""
    facility_name = serializers.CharField(source='facility.name', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    group_name = serializers.CharField(source='group.name', read_only=True)
    
    class Meta:
        model = Booking
        fields = [
            'booking_id', 'facility', 'facility_name', 'user', 'user_username',
            'group', 'group_name', 'start_time', 'end_time', 'status',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['booking_id', 'created_at', 'updated_at']


class BookingListSerializer(serializers.ModelSerializer):
    """Simplified serializer for booking list views"""
    facility_name = serializers.CharField(source='facility.name', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = Booking
        fields = [
            'booking_id', 'facility_name', 'user_username', 'start_time', 
            'end_time', 'status'
        ]