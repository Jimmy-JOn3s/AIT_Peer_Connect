from rest_framework import serializers
from .models import StudyGroup, GroupMember, GroupRating


class StudyGroupSerializer(serializers.ModelSerializer):
    """Serializer for StudyGroup model"""
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    member_count = serializers.SerializerMethodField()
    can_make_booking = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    discussion_count = serializers.SerializerMethodField()
    
    class Meta:
        model = StudyGroup
        fields = [
            'group_id', 'name', 'subject_tags', 'created_by', 'created_by_username',
            'member_count', 'can_make_booking', 'average_rating', 'discussion_count', 
            'created_at', 'updated_at'
        ]
        # created_by should be set server-side from the authenticated user (JWT)
        read_only_fields = ['group_id', 'created_by', 'created_at', 'updated_at']
    
    def get_member_count(self, obj):
        """Get number of members in the group"""
        return obj.groupmember_set.count()
    
    def get_can_make_booking(self, obj):
        """Check if group has at least 2 members to make bookings"""
        return obj.groupmember_set.count() >= 2

    def get_average_rating(self, obj):
        """Get average rating for the group. Returns 0 if no ratings exist."""
        ratings = getattr(obj, 'ratings', None)
        if not ratings:
            return 0
        qs = ratings.all()
        if not qs.exists():
            return 0
        return sum(r.rating for r in qs) / qs.count()
    
    def get_discussion_count(self, obj):
        """Get number of published discussions in the group"""
        return obj.discussions.filter(status='published').count()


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


class GroupRatingSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = GroupRating
        fields = ['id', 'group', 'user', 'user_username', 'rating', 'comment', 'created_at']
        read_only_fields = ['id', 'user', 'user_username', 'created_at']