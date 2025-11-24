from django.db import models
from django.conf import settings


class Booking(models.Model):
    """Facility bookings made by users or groups"""
    booking_id = models.AutoField(primary_key=True)
    facility = models.ForeignKey('facilities.Facility', on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    group = models.ForeignKey('groups.StudyGroup', on_delete=models.CASCADE)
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
        from groups.models import GroupMember
        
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
        
        # Enforce library hours: 8 AM to 10 PM
        start_hour = self.start_time.hour
        end_hour = self.end_time.hour
        
        # Start time must be between 8 AM (08:00) and 8 PM (20:00)
        # This ensures that a 2-hour booking starting at 8 PM ends at 10 PM
        if start_hour < 8 or start_hour >= 20:
            raise ValidationError(
                "Bookings must start between 8:00 AM and 8:00 PM. "
                "Facilities operate from 8:00 AM to 10:00 PM (library hours)."
            )
        
        # End time must not exceed 10 PM (22:00)
        if end_hour > 22 or (end_hour == 22 and self.end_time.minute > 0):
            raise ValidationError(
                "Bookings must end by 10:00 PM (library hours)."
            )
        
        # Validate that group has at least 2 members
        if self.group:
            member_count = GroupMember.objects.filter(group=self.group).count()
            if member_count < 2:
                raise ValidationError(
                    f"Group '{self.group.name}' must have at least 2 members to make a booking. "
                    f"Current member count: {member_count}"
                )
        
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