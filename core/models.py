from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


class AuditLog(models.Model):
    """Audit log for tracking system activities"""
    log_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action_type = models.CharField(max_length=100)
    timestamp = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.action_type} by {self.user.username if self.user else 'Unknown'} at {self.timestamp}"

    class Meta:
        ordering = ['-timestamp']


class Feedback(models.Model):
    """Feedback on bookings or facilities"""
    feedback_id = models.AutoField(primary_key=True)
    booking = models.ForeignKey('bookings.Booking', on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    rating = models.PositiveIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text="Rating from 1 to 5"
    )
    comments = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Feedback for {self.booking} - {self.rating}/5"

    class Meta:
        unique_together = ('booking', 'user')