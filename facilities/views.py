from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Avg
import redis
import json
import os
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
    facilities_data = serializer.data
    
    # Get library room availability and bookings from Redis
    try:
        r = redis.Redis(
            host=os.getenv("REDIS_HOST", "localhost"),
            port=int(os.getenv("REDIS_PORT", 6379)),
            db=0,
            socket_connect_timeout=2
        )
        
        # Get current availability
        library_rooms_data = r.get("library_rooms")
        # Get full day bookings
        library_bookings_data = r.get("library_bookings")
        
        library_availability = {}
        library_bookings_map = {}
        
        if library_rooms_data:
            library_rooms = json.loads(library_rooms_data)
            library_availability = {room['name']: room for room in library_rooms}
        
        if library_bookings_data:
            library_bookings = json.loads(library_bookings_data)
            library_bookings_map = {room['name']: room for room in library_bookings}
        
        # Update facilities data with Redis information
        for facility in facilities_data:
            facility_name = facility.get('name', '')
            
            # Check if this facility matches a library room
            if facility_name in library_availability:
                room_info = library_availability[facility_name]
                facility['available_now'] = room_info['available']
                facility['current_slot'] = room_info.get('current_slot')
                facility['booked_by'] = room_info.get('booked_by')
                facility['redis_sync'] = True
            else:
                facility['redis_sync'] = False
            
            # Add full day bookings if available
            if facility_name in library_bookings_map:
                booking_info = library_bookings_map[facility_name]
                facility['todays_bookings'] = booking_info.get('bookings', [])
                facility['total_bookings_today'] = booking_info.get('total_bookings', 0)
            else:
                facility['todays_bookings'] = []
                facility['total_bookings_today'] = 0
    
    except Exception as e:
        # Log error but don't fail the request
        print(f"Redis error: {str(e)}")
        # Add fallback indicator
        for facility in facilities_data:
            facility['redis_sync'] = False
            facility['todays_bookings'] = []
            facility['total_bookings_today'] = 0
    
    return Response({
        "available_facilities": facilities_data,
        "count": len(facilities_data),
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