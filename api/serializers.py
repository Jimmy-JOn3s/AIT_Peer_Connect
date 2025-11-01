from rest_framework import serializers
from django.contrib.auth.hashers import make_password
from .models import User, StudyGroup, GroupMember, Facility, Booking, Notification, AuditLog, Feedback
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model"""
    password = serializers.CharField(write_only=True, min_length=8)
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 
            'password', 'role', 'program_department', 'academic_interests',
            'is_active', 'date_joined', 'last_login'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'date_joined': {'read_only': True},
            'last_login': {'read_only': True},
        }
    
    def create(self, validated_data):
        """Create user with hashed password"""
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.password = make_password(password)
        user.save()
        return user
    
    def update(self, instance, validated_data):
        """Update user, hash password if provided"""
        password = validated_data.pop('password', None)
        if password:
            instance.password = make_password(password)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class StudyGroupSerializer(serializers.ModelSerializer):
    """Serializer for StudyGroup model"""
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    member_count = serializers.SerializerMethodField()
    
    class Meta:
        model = StudyGroup
        fields = [
            'group_id', 'name', 'subject_tags', 'created_by', 'created_by_username',
            'member_count', 'created_at', 'updated_at'
        ]
        # created_by should be set server-side from the authenticated user (JWT)
        read_only_fields = ['group_id', 'created_by', 'created_at', 'updated_at']
    
    def get_member_count(self, obj):
        """Get number of members in the group"""
        return obj.groupmember_set.count()


class GroupMemberSerializer(serializers.ModelSerializer):
    """Serializer for GroupMember model"""
    username = serializers.CharField(source='user.username', read_only=True)
    group_name = serializers.CharField(source='group.name', read_only=True)
    
    class Meta:
        model = GroupMember
        fields = [
            'id', 'user', 'username', 'group', 'group_name', 
            'role_in_group', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']


class FacilitySerializer(serializers.ModelSerializer):
    """Serializer for Facility model"""
    available_now = serializers.SerializerMethodField()
    
    class Meta:
        model = Facility
        fields = [
            'facility_id', 'name', 'type', 'capacity', 'location',
            'available_now', 'created_at', 'updated_at'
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


class BookingSerializer(serializers.ModelSerializer):
    """Serializer for Booking model"""
    user_username = serializers.CharField(source='user.username', read_only=True)
    facility_name = serializers.CharField(source='facility.name', read_only=True)
    group_name = serializers.CharField(source='group.name', read_only=True)
    duration_hours = serializers.SerializerMethodField()
    
    class Meta:
        model = Booking
        fields = [
            'booking_id', 'facility', 'facility_name', 'user', 'user_username',
            'group', 'group_name', 'start_time', 'end_time', 'duration_hours',
            'status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['booking_id', 'user', 'created_at', 'updated_at']
    
    def get_duration_hours(self, obj):
        """Calculate booking duration in hours"""
        duration = obj.end_time - obj.start_time
        return round(duration.total_seconds() / 3600, 2)
    
    def validate(self, data):
        """Validate booking times, conflicts, and group membership"""
        from django.utils import timezone
        
        start_time = data.get('start_time')
        end_time = data.get('end_time')
        facility = data.get('facility')
        group = data.get('group')
        
        # Check if end time is after start time
        if end_time <= start_time:
            raise serializers.ValidationError("End time must be after start time.")
        
        # Validate group is required
        if not group:
            raise serializers.ValidationError("A group must be selected for the booking.")
        
        # Ensure start time is not in the past
        if start_time < timezone.now():
            raise serializers.ValidationError("Cannot create bookings in the past.")
        
        # Enforce exactly 2-hour booking slots
        duration = end_time - start_time
        if duration.total_seconds() != 2 * 60 * 60:  # Exactly 2 hours
            raise serializers.ValidationError("Bookings must be exactly 2 hours long.")
        
        # Validate start time is on the hour (optional - for cleaner scheduling)
        if start_time.minute != 0 or start_time.second != 0:
            raise serializers.ValidationError("Booking start time must be on the hour (e.g., 9:00, 10:00, etc.).")
        
        # Check for overlapping bookings with more thorough validation
        overlapping_bookings = Booking.objects.filter(
            facility=facility,
            status__in=['confirmed', 'pending']
        )
        
        # Exclude current booking if this is an update
        if self.instance:
            overlapping_bookings = overlapping_bookings.exclude(booking_id=self.instance.booking_id)
        
        # Check each booking for overlap
        for booking in overlapping_bookings:
            if (start_time < booking.end_time and end_time > booking.start_time):
                raise serializers.ValidationError({
                    'non_field_errors': [
                        f"This time slot overlaps with an existing booking from "
                        f"{booking.start_time.strftime('%Y-%m-%d %H:%M')} to "
                        f"{booking.end_time.strftime('%Y-%m-%d %H:%M')} "
                        f"by {booking.user.username} for group '{booking.group.name}'."
                    ]
                })
        
        return data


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
    
    def validate_rating(self, value):
        """Validate rating is between 1 and 5"""
        if not 1 <= value <= 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


# Simplified serializers for list views
class UserListSerializer(serializers.ModelSerializer):
    """Simplified User serializer for list views"""
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'is_active']


class BookingListSerializer(serializers.ModelSerializer):
    """Simplified Booking serializer for list views"""
    facility_name = serializers.CharField(source='facility.name', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = Booking
        fields = [
            'booking_id', 'facility_name', 'user_username', 
            'start_time', 'end_time', 'status'
        ]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        # Get default token
        token = super().get_token(user)

        # Add custom claims
        token['role'] = getattr(user, 'role', None)

        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        # Also include role in response body
        data['role'] = getattr(self.user, 'role', None)
        return data