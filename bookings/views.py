from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
from django.shortcuts import get_object_or_404
from django.db.models import Q
from django.utils import timezone
from django.contrib.auth import get_user_model
from .models import Booking
from .serializers import BookingSerializer, BookingListSerializer

User = get_user_model()


class BookingListCreateView(generics.ListCreateAPIView):
    """List all bookings or create a new booking"""
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        # Set the user based on the authenticated user
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
        
        # Get the facility to check if approval is required
        facility = serializer.validated_data.get('facility')
        
        # If facility doesn't require approval, auto-confirm the booking
        if facility and not facility.approval_required:
            serializer.save(user=user, status='confirmed')
        else:
            # Facility requires approval, save as pending
            serializer.save(user=user, status='pending')


class BookingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a booking"""
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    lookup_field = 'booking_id'
    permission_classes = [IsAuthenticated]
    
    def update(self, request, *args, **kwargs):
        booking = self.get_object()
        user = getattr(request, 'user', None)
        
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
            
        # Only the booking owner or admin can edit bookings
        if booking.user != user and not user.role == 'admin':
            raise PermissionDenied("You can only edit your own bookings.")
            
        return super().update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        booking = self.get_object()
        user = getattr(request, 'user', None)
        
        if not user or not user.is_authenticated:
            raise PermissionDenied("Authentication credentials were not provided.")
            
        # Only the booking owner or admin can delete bookings
        if booking.user != user and not user.role == 'admin':
            raise PermissionDenied("You can only delete your own bookings.")
            
        return super().destroy(request, *args, **kwargs)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_booking_status(request, booking_id):
    """Update the status of a booking"""
    booking = get_object_or_404(Booking, booking_id=booking_id)
    user = getattr(request, 'user', None)
    
    # Only the booking owner or admin can update status
    if booking.user != user and not user.role == 'admin':
        raise PermissionDenied("You can only update your own bookings.")
    
    new_status = request.data.get('status')
    if new_status not in ['pending', 'confirmed', 'cancelled', 'completed']:
        return Response(
            {"error": "Invalid status. Must be one of: pending, confirmed, cancelled, completed"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    booking.status = new_status
    booking.save()
    
    serializer = BookingSerializer(booking)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_approve_booking(request, booking_id):
    """Admin endpoint to approve or reject a booking that requires approval"""
    user = getattr(request, 'user', None)
    
    # Only admins can approve bookings
    if not user.role == 'admin':
        raise PermissionDenied("Only administrators can approve bookings.")
    
    booking = get_object_or_404(Booking, booking_id=booking_id)
    
    # Check if the facility requires approval
    if not booking.facility.approval_required:
        return Response(
            {"error": "This facility does not require approval. Bookings are auto-confirmed."},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    action = request.data.get('action')  # 'approve' or 'reject'
    
    if action == 'approve':
        booking.status = 'confirmed'
        booking.save()
        serializer = BookingSerializer(booking)
        return Response({
            "message": "Booking approved successfully",
            "booking": serializer.data
        })
    elif action == 'reject':
        booking.status = 'cancelled'
        booking.save()
        serializer = BookingSerializer(booking)
        return Response({
            "message": "Booking rejected",
            "booking": serializer.data
        })
    else:
        return Response(
            {"error": "Invalid action. Must be 'approve' or 'reject'"},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def pending_approvals(request):
    """Get all bookings pending admin approval (admin only)"""
    user = getattr(request, 'user', None)
    
    # Only admins can access this endpoint
    if not user.role == 'admin':
        raise PermissionDenied("This endpoint is only accessible to administrators.")
    
    # Get all pending bookings for facilities that require approval
    pending_bookings = Booking.objects.filter(
        status='pending',
        facility__approval_required=True
    ).select_related('facility', 'user', 'group').order_by('created_at')
    
    serializer = BookingSerializer(pending_bookings, many=True)
    
    return Response({
        "pending_bookings": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_bookings(request, user_id):
    """Get all bookings for a specific user"""
    user = get_object_or_404(User, id=user_id)
    request_user = getattr(request, 'user', None)
    
    # Users can only see their own bookings, admins can see any user's bookings
    if user != request_user and not request_user.role == 'admin':
        raise PermissionDenied("You can only view your own bookings.")
    
    bookings = Booking.objects.filter(user=user).order_by('-created_at')
    serializer = BookingSerializer(bookings, many=True)
    
    return Response({
        "user": user.username,
        "bookings": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_all_bookings(request):
    """Get all bookings with optional filters (admin only)"""
    user = getattr(request, 'user', None)
    
    # Only admins can access this endpoint
    if not user.role == 'admin':
        raise PermissionDenied("This endpoint is only accessible to administrators.")
    
    # Get query parameters for filtering
    status_filter = request.GET.get('status')
    facility_id = request.GET.get('facility_id')
    group_id = request.GET.get('group_id')
    user_id = request.GET.get('user_id')
    from_date = request.GET.get('from_date')
    to_date = request.GET.get('to_date')
    
    # Start with all bookings
    queryset = Booking.objects.all()
    
    # Apply filters
    filters_applied = {}
    
    if status_filter:
        queryset = queryset.filter(status=status_filter)
        filters_applied['status'] = status_filter
    
    if facility_id:
        queryset = queryset.filter(facility_id=facility_id)
        filters_applied['facility_id'] = facility_id
    
    if group_id:
        queryset = queryset.filter(group_id=group_id)
        filters_applied['group_id'] = group_id
    
    if user_id:
        queryset = queryset.filter(user_id=user_id)
        filters_applied['user_id'] = user_id
    
    if from_date:
        try:
            from_datetime = timezone.datetime.fromisoformat(from_date.replace('Z', '+00:00'))
            queryset = queryset.filter(start_time__gte=from_datetime)
            filters_applied['from_date'] = from_date
        except ValueError:
            return Response(
                {"error": "Invalid from_date format. Use ISO format."},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    if to_date:
        try:
            to_datetime = timezone.datetime.fromisoformat(to_date.replace('Z', '+00:00'))
            queryset = queryset.filter(end_time__lte=to_datetime)
            filters_applied['to_date'] = to_date
        except ValueError:
            return Response(
                {"error": "Invalid to_date format. Use ISO format."},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    # Order by creation time (newest first)
    queryset = queryset.order_by('-created_at')
    
    # Serialize the results
    serializer = BookingSerializer(queryset, many=True)
    
    return Response({
        "bookings": serializer.data,
        "count": len(serializer.data),
        "filters_applied": filters_applied
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_bookings(request):
    """Get current user's bookings (convenience endpoint)"""
    user = getattr(request, 'user', None)
    
    if not user or not user.is_authenticated:
        raise PermissionDenied("Authentication credentials were not provided.")
    
    bookings = Booking.objects.filter(user=user).order_by('-created_at')
    serializer = BookingSerializer(bookings, many=True)
    
    return Response({
        "user": user.username,
        "bookings": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def upcoming_bookings(request):
    """Get upcoming bookings for the current user"""
    user = getattr(request, 'user', None)
    
    if not user or not user.is_authenticated:
        raise PermissionDenied("Authentication credentials were not provided.")
    
    now = timezone.now()
    bookings = Booking.objects.filter(
        user=user,
        start_time__gt=now,
        status__in=['confirmed', 'pending']
    ).order_by('start_time')
    
    serializer = BookingSerializer(bookings, many=True)
    
    return Response({
        "user": user.username,
        "upcoming_bookings": serializer.data,
        "count": len(serializer.data)
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def booking_conflicts(request):
    """Check for booking conflicts for a given time slot"""
    facility_id = request.GET.get('facility_id')
    start_time = request.GET.get('start_time')
    end_time = request.GET.get('end_time')
    
    if not all([facility_id, start_time, end_time]):
        return Response(
            {"error": "facility_id, start_time, and end_time are required."},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        start_datetime = timezone.datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_datetime = timezone.datetime.fromisoformat(end_time.replace('Z', '+00:00'))
    except ValueError:
        return Response(
            {"error": "Invalid datetime format. Use ISO format."},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Check for overlapping bookings
    conflicting_bookings = Booking.objects.filter(
        facility_id=facility_id,
        status__in=['pending', 'confirmed'],
        start_time__lt=end_datetime,
        end_time__gt=start_datetime
    )
    
    serializer = BookingListSerializer(conflicting_bookings, many=True)
    
    return Response({
        "has_conflicts": conflicting_bookings.exists(),
        "conflicting_bookings": serializer.data,
        "count": len(serializer.data)
    })