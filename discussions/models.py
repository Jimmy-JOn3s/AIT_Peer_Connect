from django.db import models
from django.conf import settings


class Discussion(models.Model):
    """Discussion threads attached to a StudyGroup"""
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Published')
    ]

    id = models.AutoField(primary_key=True)
    group = models.ForeignKey('groups.StudyGroup', on_delete=models.CASCADE, related_name='discussions')
    title = models.CharField(max_length=255)
    body = models.TextField()
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='discussions')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    # Primary attachment kept for backward compatibility
    attachment = models.FileField(upload_to='discussion_attachments/', null=True, blank=True)
    # Support up to 5 additional attachments as a JSON list of file paths
    attachments = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.group.name})"


class Comment(models.Model):
    """Comments for a discussion. Moderation handled via `is_approved`."""
    id = models.AutoField(primary_key=True)
    discussion = models.ForeignKey(Discussion, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='comments')
    body = models.TextField()
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Comment by {self.author.username} on {self.discussion.title}"


class DiscussionRating(models.Model):
    """Ratings for discussions (1-5). One rating per user per discussion."""
    id = models.AutoField(primary_key=True)
    discussion = models.ForeignKey(Discussion, on_delete=models.CASCADE, related_name='ratings')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='discussion_ratings')
    rating = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('discussion', 'user')

    def __str__(self):
        return f"{self.rating} by {self.user.username} on {self.discussion.title}"
