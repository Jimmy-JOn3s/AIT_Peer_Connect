from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from .models import Discussion, Comment, DiscussionRating
from .serializers import DiscussionSerializer, CommentSerializer, DiscussionRatingSerializer
from groups.models import StudyGroup, GroupMember


class DiscussionListCreateView(generics.ListCreateAPIView):
    queryset = Discussion.objects.all()
    serializer_class = DiscussionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        group_id = self.request.query_params.get('group')
        user = self.request.user
        
        qs = super().get_queryset()
        
        # Admins can see all discussions
        if user.is_staff or user.is_superuser:
            if group_id:
                qs = qs.filter(group_id=group_id, status='published')
            else:
                qs = qs.filter(status='published')
            return qs
        
        # Regular users only see discussions from groups they're members of
        if group_id:
            # Only show discussions if user is a member of the group
            if not GroupMember.objects.filter(user=user, group_id=group_id).exists():
                return Discussion.objects.none()
            qs = qs.filter(group_id=group_id, status='published')
        else:
            # If no group specified, show discussions from all groups user is member of
            user_group_ids = GroupMember.objects.filter(user=user).values_list('group_id', flat=True)
            qs = qs.filter(group_id__in=user_group_ids, status='published')
        return qs

    def perform_create(self, serializer):
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            return Response({'error': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)

        group = serializer.validated_data.get('group')
        
        # Check if user is a member of the group
        try:
            membership = GroupMember.objects.get(user=user, group=group)
        except GroupMember.DoesNotExist:
            raise PermissionError('Only group members can create discussions.')
        
        # Only admins and mentors can create discussions
        if membership.role_in_group not in ['admin', 'mentor']:
            raise PermissionError('Only group admins and mentors can create discussions.')

        serializer.save(author=user)


class DiscussionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Discussion.objects.all()
    serializer_class = DiscussionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Allow admins to view/update/delete all discussions, members to view their group discussions"""
        user = self.request.user
        
        # Admins can access all discussions
        if user.is_staff or user.is_superuser:
            return Discussion.objects.all()
        
        # Get IDs of groups user is a member of
        user_group_ids = GroupMember.objects.filter(user=user).values_list('group_id', flat=True)
        return Discussion.objects.filter(group_id__in=user_group_ids)
    
    def perform_destroy(self, instance):
        """Allow admins to delete any discussion"""
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            raise PermissionError('Only administrators can delete discussions.')
        instance.delete()


class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer

    def get_queryset(self):
        discussion_id = self.kwargs.get('discussion_id')
        user = self.request.user
        
        # Admins can see all comments (including pending ones)
        if user.is_staff or user.is_superuser:
            return Comment.objects.filter(discussion_id=discussion_id)
        
        # Regular users only see approved comments
        qs = Comment.objects.filter(discussion_id=discussion_id, is_approved=True)
        return qs

    def perform_create(self, serializer):
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            raise PermissionError('Authentication required.')

        discussion = get_object_or_404(Discussion, id=self.kwargs.get('discussion_id'))
        # Only group members can comment
        if not GroupMember.objects.filter(user=user, group=discussion.group).exists():
            raise PermissionError('Only group members can comment on discussions.')

        serializer.save(author=user, discussion=discussion)


class CommentDetailView(generics.RetrieveDestroyAPIView):
    """View for retrieving and deleting individual comments"""
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        discussion_id = self.kwargs.get('discussion_id')
        return Comment.objects.filter(discussion_id=discussion_id)
    
    def perform_destroy(self, instance):
        """Allow admins to delete any comment"""
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            raise PermissionError('Only administrators can delete comments.')
        instance.delete()


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def approve_comment(request, discussion_id, comment_id):
    """Group admin, group creator, or site admin can approve a comment."""
    discussion = get_object_or_404(Discussion, id=discussion_id)
    comment = get_object_or_404(Comment, id=comment_id, discussion=discussion)
    user = request.user

    # Admins can approve any comment
    if user.is_staff or user.is_superuser:
        comment.is_approved = True
        comment.save()
        serializer = CommentSerializer(comment)
        return Response({'message': 'Comment approved.', 'comment': serializer.data})

    # Check permission: must be group creator or admin in the group
    is_group_admin = GroupMember.objects.filter(group=discussion.group, user=user, role_in_group='admin').exists()
    if discussion.group.created_by != user and not is_group_admin:
        return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    comment.is_approved = True
    comment.save()
    serializer = CommentSerializer(comment)
    return Response({'message': 'Comment approved.', 'comment': serializer.data})


class DiscussionRatingCreateUpdateView(generics.CreateAPIView):
    serializer_class = DiscussionRatingSerializer

    def perform_create(self, serializer):
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            raise PermissionError('Authentication required.')

        discussion = serializer.validated_data.get('discussion')
        # Only group members can rate discussion
        if not GroupMember.objects.filter(user=user, group=discussion.group).exists():
            raise PermissionError('Only group members can rate discussions.')

        # If user already rated, update instead
        obj, created = DiscussionRating.objects.update_or_create(
            discussion=discussion, user=user,
            defaults={'rating': serializer.validated_data.get('rating')}
        )
        return obj


@api_view(['GET'])
def discussion_ratings(request, discussion_id):
    discussion = get_object_or_404(Discussion, id=discussion_id)
    ratings = discussion.ratings.all()
    serializer = DiscussionRatingSerializer(ratings, many=True)
    avg = None
    if ratings.exists():
        avg = sum(r.rating for r in ratings) / ratings.count()
    return Response({'discussion': discussion.title, 'average_rating': avg, 'ratings': serializer.data})
