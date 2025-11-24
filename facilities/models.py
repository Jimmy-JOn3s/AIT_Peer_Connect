from django.db import models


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
    approval_required = models.BooleanField(
        default=True,
        help_text="If False, bookings are auto-approved (first-come-first-serve). If True, admin approval is required."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.type})"

    class Meta:
        verbose_name_plural = "Facilities"