from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404
from django.conf import settings
from .models import StudyGroup, GroupMember, GroupRating
from .serializers import StudyGroupSerializer, GroupMemberSerializer


class StudyGroupListCreateView(generics.ListCreateAPIView):
    """List all study groups or create a new study group"""
    queryset = StudyGroup.objects.all()
    serializer_class = StudyGroupSerializer
    
    def get_permissions(self):
        # Allow unauthenticated users to list groups, but require authentication to create
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return super().get_permissions()

    def perform_create(self, serializer):
        # Set the creator based on the authenticated user (from JWT/auth middleware)
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
        
        # Save the group with the creator
        group = serializer.save(created_by=user)
        
        # Automatically add the creator as an admin member of the group
        GroupMember.objects.create(
            user=user,
            group=group,
            role_in_group='admin'  # Creator gets admin role
        )


class StudyGroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a study group"""
    queryset = StudyGroup.objects.all()
    serializer_class = StudyGroupSerializer
    lookup_field = 'group_id'
    
    def get_permissions(self):
        # Allow anyone to retrieve group details, but require authentication for update/delete
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated()]
        return super().get_permissions()
    
    def update(self, request, *args, **kwargs):
        group = self.get_object()
        user = getattr(request, 'user', None)
        
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
            
        if group.created_by != user:
            raise PermissionDenied("You can only edit groups that you created.")
            
        return super().update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        group = self.get_object()
        user = getattr(request, 'user', None)
        
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
            
        if group.created_by != user:
            raise PermissionDenied("You can only delete groups that you created.")
            
        return super().destroy(request, *args, **kwargs)


class GroupMemberListCreateView(generics.ListCreateAPIView):
    """List all group members or add a member to a group"""
    queryset = GroupMember.objects.all()
    serializer_class = GroupMemberSerializer


class GroupMemberDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or remove a group member"""
    queryset = GroupMember.objects.all()
    serializer_class = GroupMemberSerializer


@api_view(['GET'])
def group_members(request, group_id):
    """Get all members of a specific group"""
    group = get_object_or_404(StudyGroup, group_id=group_id)
    members = GroupMember.objects.filter(group=group)
    serializer = GroupMemberSerializer(members, many=True)
    return Response({
        "group": group.name,
        "members": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def join_group(request, group_id):
    """Allow a user to join a study group"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if user is already a member
        if GroupMember.objects.filter(user=user, group=group).exists():
            return Response(
                {"error": "You are already a member of this group."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create the group membership
        membership = GroupMember.objects.create(
            user=user,
            group=group,
            role_in_group='member'  # Default role for joining users
        )
        
        # Create notification for group creator
        from notifications.models import Notification
        Notification.objects.create(
            user=group.created_by,
            message=f"{user.username} has joined your group '{group.name}'"
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully joined group '{group.name}'",
            "membership": serializer.data
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to join group: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def leave_group(request, group_id):
    """Allow a user to leave a study group"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if user is a member
        try:
            membership = GroupMember.objects.get(user=user, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "You are not a member of this group."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Prevent group creator/admin from leaving the group
        is_creator = group.created_by == user
        is_admin = membership.role_in_group == 'admin'
        
        if is_creator or is_admin:
            return Response(
                {"error": "Group administrators and creators cannot leave the group. Please transfer admin rights or delete the group instead."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Remove the membership
        membership.delete()
        
        # Create notification for group creator
        from notifications.models import Notification
        Notification.objects.create(
            user=group.created_by,
            message=f"{user.username} has left your group '{group.name}'"
        )
        
        return Response({
            "message": f"Successfully left group '{group.name}'"
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to leave group: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_membership(request, group_id):
    """Check if current user is a member of a specific group"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        try:
            membership = GroupMember.objects.get(user=user, group=group)
            serializer = GroupMemberSerializer(membership)
            return Response({
                "is_member": True,
                "membership": serializer.data
            })
        except GroupMember.DoesNotExist:
            return Response({
                "is_member": False,
                "membership": None
            })
            
    except Exception as e:
        return Response(
            {"error": f"Failed to check membership: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def promote_member(request, group_id, member_id):
    """Promote a group member from 'member' to 'mentor'"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if current user has permission to manage members
        # Must be admin user or group creator
        if not (user.role == 'admin' or group.created_by == user):
            return Response(
                {"error": "You don't have permission to manage group members."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the member to promote
        try:
            membership = GroupMember.objects.get(id=member_id, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "Member not found in this group."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check if member can be promoted
        if membership.role_in_group != 'member':
            return Response(
                {"error": f"Cannot promote {membership.user.username}. Only regular members can be promoted to mentor."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Promote the member
        membership.role_in_group = 'mentor'
        membership.save()
        
        # Create notification for the promoted user
        from notifications.models import Notification
        Notification.objects.create(
            user=membership.user,
            message=f"You have been promoted to mentor in group '{group.name}'"
        )
        
        # Create audit log
        from core.models import AuditLog
        AuditLog.objects.create(
            user=user,
            action_type='promote_member'
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully promoted {membership.user.username} to mentor.",
            "membership": serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to promote member: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def demote_member(request, group_id, member_id):
    """Demote a group member from 'mentor' to 'member'"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if current user has permission to manage members
        # Must be admin user or group creator
        if not (user.role == 'admin' or group.created_by == user):
            return Response(
                {"error": "You don't have permission to manage group members."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the member to demote
        try:
            membership = GroupMember.objects.get(id=member_id, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "Member not found in this group."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check if member can be demoted
        if membership.role_in_group != 'mentor':
            return Response(
                {"error": f"Cannot demote {membership.user.username}. Only mentors can be demoted to regular member."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Demote the member
        membership.role_in_group = 'member'
        membership.save()
        
        # Create notification for the demoted user
        from notifications.models import Notification
        Notification.objects.create(
            user=membership.user,
            message=f"Your role has been changed to member in group '{group.name}'"
        )
        
        # Create audit log
        from core.models import AuditLog
        AuditLog.objects.create(
            user=user,
            action_type='demote_member'
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully demoted {membership.user.username} to regular member.",
            "membership": serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to demote member: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_member_role(request, group_id, member_id):
    """Update a group member's role (generic endpoint for role changes)"""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user
        
        # Check if current user has permission to manage members
        # Must be admin user or group creator
        if not (user.role == 'admin' or group.created_by == user):
            return Response(
                {"error": "You don't have permission to manage group members."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get the member to update
        try:
            membership = GroupMember.objects.get(id=member_id, group=group)
        except GroupMember.DoesNotExist:
            return Response(
                {"error": "Member not found in this group."},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get the new role from request
        new_role = request.data.get('role_in_group')
        if not new_role:
            return Response(
                {"error": "role_in_group field is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate the new role
        valid_roles = ['member', 'mentor']  # Don't allow promoting to admin
        if new_role not in valid_roles:
            return Response(
                {"error": f"Invalid role. Must be one of: {', '.join(valid_roles)}"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Don't allow demoting admins
        if membership.role_in_group == 'admin':
            return Response(
                {"error": "Cannot change role of group admin."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        old_role = membership.role_in_group
        
        # Update the role
        membership.role_in_group = new_role
        membership.save()
        
        # Create notification for the user
        role_display = {'member': 'member', 'mentor': 'mentor'}
        from notifications.models import Notification
        Notification.objects.create(
            user=membership.user,
            message=f"Your role has been changed to {role_display[new_role]} in group '{group.name}'"
        )
        
        # Create audit log
        action_type = 'promote_member' if new_role == 'mentor' else 'demote_member'
        from core.models import AuditLog
        AuditLog.objects.create(
            user=user,
            action_type=action_type
        )
        
        serializer = GroupMemberSerializer(membership)
        return Response({
            "message": f"Successfully updated {membership.user.username}'s role to {role_display[new_role]}.",
            "membership": serializer.data
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {"error": f"Failed to update member role: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def rate_group(request, group_id):
    """Allow a group member to submit or update a rating for the group."""
    try:
        group = get_object_or_404(StudyGroup, group_id=group_id)
        user = request.user

        # Only members can rate the group
        if not GroupMember.objects.filter(user=user, group=group).exists():
            return Response({"error": "Only group members can rate this group."}, status=status.HTTP_403_FORBIDDEN)

        rating_value = request.data.get('rating')
        if rating_value is None:
            return Response({"error": "rating field is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            rating_value = int(rating_value)
        except (ValueError, TypeError):
            return Response({"error": "rating must be an integer between 1 and 5."}, status=status.HTTP_400_BAD_REQUEST)

        if rating_value < 1 or rating_value > 5:
            return Response({"error": "rating must be between 1 and 5."}, status=status.HTTP_400_BAD_REQUEST)

        comment = request.data.get('comment')

        obj, created = GroupRating.objects.update_or_create(
            group=group, user=user,
            defaults={'rating': rating_value, 'comment': comment}
        )

        return Response({
            "message": "Rating submitted.",
            "rating": {
                "id": obj.id,
                "group": group.name,
                "user": user.username,
                "rating": obj.rating,
                "comment": obj.comment,
                "created_at": obj.created_at
            }
        }, status=status.HTTP_200_OK)

    except Exception as e:
        return Response({"error": f"Failed to submit rating: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
def list_group_ratings(request, group_id):
    """List ratings for a group and return the average."""
    group = get_object_or_404(StudyGroup, group_id=group_id)
    ratings = GroupRating.objects.filter(group=group)
    data = []
    for r in ratings:
        data.append({
            'id': r.id,
            'user': r.user.username,
            'rating': r.rating,
            'comment': r.comment,
            'created_at': r.created_at,
        })
    avg = None
    if ratings.exists():
        avg = sum(r.rating for r in ratings) / ratings.count()
    return Response({
        'group': group.name,
        'average_rating': avg,
        'ratings': data
    })