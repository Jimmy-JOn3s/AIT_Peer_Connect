from django.db import models
from django.conf import settings


class StudyGroup(models.Model):
    """Study groups that users can join"""
    group_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=100)
    subject_tags = models.TextField(help_text="Comma-separated subject tags")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='created_groups')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def get_member_count(self):
        """Get the number of members in this group"""
        return GroupMember.objects.filter(group=self).count()
    
    def can_make_booking(self):
        """Check if group has enough members to make a booking (at least 2)"""
        return self.get_member_count() >= 2

    def __str__(self):
        return self.name


class GroupMember(models.Model):
    """Many-to-many relationship between users and study groups"""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    group = models.ForeignKey(StudyGroup, on_delete=models.CASCADE)
    role_in_group = models.CharField(max_length=50, choices=[
        ('member', 'Member'),
        ('admin', 'Admin'),
        ('mentor', 'Mentor')
    ], default='member')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'group')

    def __str__(self):
        return f"{self.user.username} in {self.group.name}"


class GroupRating(models.Model):
    """Ratings for StudyGroup by group members. One rating per user per group."""
    id = models.AutoField(primary_key=True)
    group = models.ForeignKey(StudyGroup, on_delete=models.CASCADE, related_name='ratings')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='group_ratings')
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('group', 'user')

    def __str__(self):
        return f"{self.rating} by {self.user.username} on {self.group.name}"