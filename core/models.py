from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


class AuditLog(models.Model):
    """Comprehensive audit log for tracking all system activities"""
    
    # Action type choices
    ACTION_TYPES = [
        ('auth.login', 'User Login'),
        ('auth.logout', 'User Logout'),
        ('auth.register', 'User Registration'),
        ('auth.token_refresh', 'Token Refresh'),
        ('user.create', 'User Created'),
        ('user.update', 'User Updated'),
        ('user.delete', 'User Deleted'),
        ('booking.create', 'Booking Created'),
        ('booking.update', 'Booking Updated'),
        ('booking.delete', 'Booking Deleted'),
        ('facility.create', 'Facility Created'),
        ('facility.update', 'Facility Updated'),
        ('facility.delete', 'Facility Deleted'),
        ('group.create', 'Group Created'),
        ('group.update', 'Group Updated'),
        ('group.delete', 'Group Deleted'),
        ('group.join', 'Joined Group'),
        ('group.leave', 'Left Group'),
        ('discussion.create', 'Discussion Created'),
        ('discussion.update', 'Discussion Updated'),
        ('discussion.delete', 'Discussion Deleted'),
        ('notification.create', 'Notification Created'),
        ('feedback.create', 'Feedback Created'),
        ('feedback.update', 'Feedback Updated'),
        ('api.get', 'API GET Request'),
        ('api.post', 'API POST Request'),
        ('api.put', 'API PUT Request'),
        ('api.patch', 'API PATCH Request'),
        ('api.delete', 'API DELETE Request'),
        ('other', 'Other Action'),
    ]
    
    log_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='audit_logs'
    )
    action_type = models.CharField(max_length=100, choices=ACTION_TYPES, db_index=True)
    
    # Request details
    endpoint = models.CharField(max_length=500, blank=True, help_text="API endpoint called")
    request_method = models.CharField(max_length=10, blank=True, help_text="HTTP method (GET, POST, etc)")
    ip_address = models.GenericIPAddressField(null=True, blank=True, help_text="User's IP address")
    user_agent = models.TextField(blank=True, help_text="Browser/client user agent")
    
    # Additional context
    resource_type = models.CharField(max_length=100, blank=True, help_text="Type of resource affected (e.g., Booking, Facility)")
    resource_id = models.CharField(max_length=100, blank=True, help_text="ID of the affected resource")
    description = models.TextField(blank=True, help_text="Human-readable description of the action")
    
    # Request/Response data (stored as JSON text)
    request_data = models.TextField(blank=True, help_text="Request payload (sanitized)")
    response_status = models.IntegerField(null=True, blank=True, help_text="HTTP response status code")
    
    # Success/failure tracking
    is_success = models.BooleanField(default=True, help_text="Whether the action succeeded")
    error_message = models.TextField(blank=True, help_text="Error message if action failed")
    
    # Timestamps
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        user_str = self.user.username if self.user else 'Anonymous'
        return f"{self.get_action_type_display()} by {user_str} at {self.timestamp}"

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['-timestamp', 'user']),
            models.Index(fields=['action_type', '-timestamp']),
            models.Index(fields=['endpoint', '-timestamp']),
        ]
        verbose_name = 'Audit Log'
        verbose_name_plural = 'Audit Logs'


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