from rest_framework import serializers
from .models import StudyGroup, GroupMember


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