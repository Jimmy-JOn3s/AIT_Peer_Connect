from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.db.models import Avg
from .models import AuditLog, Feedback
from .serializers import AuditLogSerializer, FeedbackSerializer


class AuditLogListView(generics.ListAPIView):
    """List audit logs (admin only)"""
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Only admin users can view audit logs
        if self.request.user.role == 'admin':
            return AuditLog.objects.all()
        else:
            return AuditLog.objects.filter(user=self.request.user)


class FeedbackListCreateView(generics.ListCreateAPIView):
    """List all feedback or create new feedback"""
    queryset = Feedback.objects.all()
    serializer_class = FeedbackSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Users can only see their own feedback unless admin
        if self.request.user.role == 'admin':
            return Feedback.objects.all()
        return Feedback.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class FeedbackDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete feedback"""
    serializer_class = FeedbackSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'feedback_id'

    def get_queryset(self):
        # Users can only access their own feedback unless admin
        if self.request.user.role == 'admin':
            return Feedback.objects.all()
        return Feedback.objects.filter(user=self.request.user)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def facility_feedback(request, facility_id):
    """Get all feedback for a specific facility"""
    from facilities.models import Facility
    
    facility = get_object_or_404(Facility, facility_id=facility_id)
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