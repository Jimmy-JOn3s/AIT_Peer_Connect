from rest_framework import serializers
from .models import Discussion, Comment, DiscussionRating
from groups.serializers import StudyGroupSerializer
from django.conf import settings
from django.core.files.storage import default_storage
from django.utils.crypto import get_random_string
import os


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
    attachment = serializers.FileField(required=False, allow_null=True)
    attachments = serializers.ListField(
        child=serializers.FileField(),
        required=False    )

    class Meta:
        model = Discussion
        fields = [
            'id', 'group', 'title', 'body', 'author', 'author_username', 'status',
            'attachment', 'attachments', 'comment_count', 'average_rating',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'author', 'author_username', 'comment_count',
            'average_rating', 'created_at', 'updated_at',
        ]

    def validate(self, attrs):
        request = self.context.get('request')
        files = getattr(request, 'FILES', None)
        if files:
            extra_files = files.getlist('attachments')
            if len(extra_files) > 5:
                raise serializers.ValidationError({'attachments': 'You can upload up to 5 files.'})

            allowed_extensions = {'.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.png', '.jpg', '.jpeg'}
            max_size_mb = 10
            for f in extra_files:
                name_lower = f.name.lower()
                if not any(name_lower.endswith(ext) for ext in allowed_extensions):
                    raise serializers.ValidationError({'attachments': 'Unsupported file type in attachments.'})
                if f.size > max_size_mb * 1024 * 1024:
                    raise serializers.ValidationError({'attachments': f'Each file must be <= {max_size_mb} MB.'})

        return super().validate(attrs)

    def _save_attachments(self, files):
        saved_paths = []
        upload_dir = 'discussion_attachments'
        for f in files:
            base, ext = os.path.splitext(f.name)
            unique_name = f"{base}_{get_random_string(8)}{ext}"
            path = os.path.join(upload_dir, unique_name)
            saved_path = default_storage.save(path, f)
            saved_paths.append(saved_path)
        return saved_paths

    def create(self, validated_data):
        # Do not pass attachments list into Discussion.objects.create
        validated_data.pop('attachments', None)
        request = self.context.get('request')
        files = getattr(request, 'FILES', None)
        extra_files = files.getlist('attachments') if files else []

        # create discussion first
        discussion = super().create(validated_data)

        if extra_files:
            saved_paths = self._save_attachments(extra_files)
            # extend any existing JSON list
            existing = discussion.attachments or []
            discussion.attachments = existing + saved_paths
            discussion.save(update_fields=['attachments'])

        return discussion

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Always expose attachment paths as /media/... so that nginx
        # (or another frontend) can serve them, independent of hostname.
        attachments_paths = instance.attachments or []
        normalized = []
        for p in attachments_paths:
            # If it's already an absolute URL, strip scheme/host and keep path
            if p.startswith('http://') or p.startswith('https://'):
                # e.g. http://host/media/xyz -> /media/xyz
                try:
                    from urllib.parse import urlparse
                    parsed = urlparse(p)
                    path = parsed.path
                except Exception:
                    path = p
            else:
                path = p

            # Ensure path is rooted under /media/
            if not path.startswith('/media/'):
                # strip any leading slashes and prefixes like 'discussion_attachments/'
                path = path.lstrip('/')
                path = f"/media/{path}"

            normalized.append(path)

        data['attachments'] = normalized
        return data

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
