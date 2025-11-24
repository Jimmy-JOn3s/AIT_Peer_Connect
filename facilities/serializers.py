from rest_framework import serializers
from .models import Facility


class FacilitySerializer(serializers.ModelSerializer):
    """Serializer for Facility model"""
    available_now = serializers.SerializerMethodField()
    
    class Meta:
        model = Facility
        fields = [
            'facility_id', 'name', 'type', 'capacity', 'location',
            'approval_required', 'available_now', 'created_at', 'updated_at'
        ]
        read_only_fields = ['facility_id', 'created_at', 'updated_at']
    
    def get_available_now(self, obj):
        """Check if facility is available now"""
        from django.utils import timezone
        now = timezone.now()
        active_bookings = obj.booking_set.filter(
            start_time__lte=now,
            end_time__gte=now,
            status__in=['confirmed', 'pending']
        )
        return not active_bookings.exists()