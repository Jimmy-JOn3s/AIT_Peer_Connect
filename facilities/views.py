from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Avg
from .models import Facility
from .serializers import FacilitySerializer


class FacilityListCreateView(generics.ListCreateAPIView):
    """List all facilities or create a new facility"""
    queryset = Facility.objects.all()
    serializer_class = FacilitySerializer


class FacilityDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a facility"""
    queryset = Facility.objects.all()
    serializer_class = FacilitySerializer
    lookup_field = 'facility_id'


@api_view(['GET'])
def available_facilities(request):
    """Get facilities that are currently available"""
    from django.utils import timezone
    now = timezone.now()
    
    # Get facilities that don't have active bookings
    facilities = Facility.objects.exclude(
        booking__start_time__lte=now,
        booking__end_time__gte=now,
        booking__status__in=['confirmed', 'pending']
    ).distinct()
    
    serializer = FacilitySerializer(facilities, many=True)
    return Response({
        "available_facilities": serializer.data,
        "count": len(serializer.data),
        "timestamp": now
    })


@api_view(['GET'])
def facility_feedback(request, facility_id):
    """Get all feedback for a specific facility"""
    facility = get_object_or_404(Facility, facility_id=facility_id)
    
    # Import here to avoid circular imports
    from core.models import Feedback
    from core.serializers import FeedbackSerializer
    
    feedback = Feedback.objects.filter(booking__facility=facility)
    serializer = FeedbackSerializer(feedback, many=True)
    
    # Calculate average rating
    avg_rating = feedback.aggregate(
        avg_rating=Avg('rating')
    )['avg_rating'] or 0
    
    return Response({
        "facility": facility.name,
        "feedback": serializer.data,
        "count": len(serializer.data),
        "average_rating": round(avg_rating, 2)
    })