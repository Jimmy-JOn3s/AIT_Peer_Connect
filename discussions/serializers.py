from rest_framework import serializers
from .models import Discussion, Comment, DiscussionRating
from groups.serializers import StudyGroupSerializer


class CommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source='author.username', read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'discussion', 'author', 'author_username', 'body', 'is_approved', 'created_at']
        # discussion is provided by the view (URL path) so treat it as read-only for client POSTs
        read_only_fields = ['id', 'discussion', 'author', 'author_username', 'is_approved', 'created_at']


class DiscussionSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source='author.username', read_only=True)
    comment_count = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()

    class Meta:
        model = Discussion
        fields = [
            'id', 'group', 'title', 'body', 'author', 'author_username', 'status',
            'comment_count', 'average_rating', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'author', 'author_username', 'comment_count', 'average_rating', 'created_at', 'updated_at']

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_average_rating(self, obj):
        ratings = obj.ratings.all()
        if not ratings:
            return None
        return sum(r.rating for r in ratings) / ratings.count()


class DiscussionRatingSerializer(serializers.ModelSerializer):
    user_username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = DiscussionRating
        fields = ['id', 'discussion', 'user', 'user_username', 'rating', 'created_at']
        read_only_fields = ['id', 'user', 'user_username', 'created_at']
