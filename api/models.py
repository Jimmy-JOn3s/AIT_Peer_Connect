from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, MaxValueValidator


class User(AbstractUser):
    """Extended User model for the peer connect system"""
    email = models.EmailField(unique=True)
    password_hash = models.CharField(max_length=255, blank=True)
    role = models.CharField(max_length=50, choices=[
        ('student', 'Student'),
        ('admin', 'Admin')
    ], default='student')
    program_department = models.CharField(max_length=100, blank=True)
    academic_interests = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    groups = models.ManyToManyField(
        'auth.Group',
        related_name='api_user_set',
        blank=True,
        verbose_name='groups',
        help_text='The groups this user belongs to.'
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='api_user_set',
        blank=True,
        verbose_name='user permissions',
        help_text='Specific permissions for this user.'
    )
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
class StudyGroup(models.Model):
    """Study groups that users can join"""
    group_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=100)
    subject_tags = models.TextField(help_text="Comma-separated subject tags")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_groups')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class GroupMember(models.Model):
    """Many-to-many relationship between users and study groups"""
    user = models.ForeignKey(User, on_delete=models.CASCADE)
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


class Facility(models.Model):
    """Study facilities/rooms available for booking"""
    facility_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=100)
    type = models.CharField(max_length=50, choices=[
        ('room', 'Study Room'),
        ('lab', 'Computer Lab'),
        ('library', 'Library Space'),
        ('conference', 'Conference Room'),
        ('other', 'Other')
    ])
    capacity = models.PositiveIntegerField()
    location = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.type})"

    class Meta:
        verbose_name_plural = "Facilities"


class Booking(models.Model):
    """Facility bookings made by users or groups"""
    booking_id = models.AutoField(primary_key=True)
    facility = models.ForeignKey(Facility, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    group = models.ForeignKey(StudyGroup, on_delete=models.CASCADE)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    status = models.CharField(max_length=20, choices=[
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed')
    ], default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        """Validate booking constraints"""
        from django.core.exceptions import ValidationError
        from django.utils import timezone
        
        # Ensure end time is after start time
        if self.end_time <= self.start_time:
            raise ValidationError("End time must be after start time.")
        
        # Enforce 2-hour booking slots
        duration = self.end_time - self.start_time
        if duration.total_seconds() != 2 * 60 * 60:  # Exactly 2 hours in seconds
            raise ValidationError("Bookings must be exactly 2 hours long.")
        
        # Ensure start time is not in the past
        if self.start_time < timezone.now():
            raise ValidationError("Cannot create bookings in the past.")
        
        # Check for overlapping bookings
        overlapping_bookings = Booking.objects.filter(
            facility=self.facility,
            status__in=['pending', 'confirmed']
        ).exclude(booking_id=self.booking_id)  # Exclude current booking for updates
        
        for booking in overlapping_bookings:
            # Check if there's any overlap
            if (self.start_time < booking.end_time and self.end_time > booking.start_time):
                raise ValidationError(
                    f"This time slot overlaps with an existing booking from "
                    f"{booking.start_time.strftime('%Y-%m-%d %H:%M')} to "
                    f"{booking.end_time.strftime('%Y-%m-%d %H:%M')}."
                )
    
    def save(self, *args, **kwargs):
        """Override save to call clean validation"""
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.facility.name} - {self.start_time.strftime('%Y-%m-%d %H:%M')}"

    class Meta:
        ordering = ['start_time']
        # Add database-level constraint for non-overlapping bookings
        constraints = [
            models.CheckConstraint(
                check=models.Q(end_time__gt=models.F('start_time')),
                name='booking_end_after_start'
            )
        ]


class Notification(models.Model):
    """Notifications sent to users"""
    notification_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Notification for {self.user.username}: {self.message[:50]}..."

    class Meta:
        ordering = ['-created_at']


class AuditLog(models.Model):
    """Audit log for tracking system activities"""
    log_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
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
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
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

