from django.urls import path
from .views import (
    BookingListCreateView, BookingDetailView, update_booking_status,
    user_bookings, admin_all_bookings, my_bookings, upcoming_bookings,
    booking_conflicts, admin_approve_booking, pending_approvals
)

urlpatterns = [
    # Main booking endpoints
    path('', BookingListCreateView.as_view(), name='booking_list_create'),
    path('<int:booking_id>/', BookingDetailView.as_view(), name='booking_detail'),
    path('<int:booking_id>/status/', update_booking_status, name='update_booking_status'),
    
    # User-specific booking endpoints
    path('my/', my_bookings, name='my_bookings'),
    path('upcoming/', upcoming_bookings, name='upcoming_bookings'),
    
    # Admin endpoints
    path('admin/all/', admin_all_bookings, name='admin_all_bookings'),
    path('admin/pending/', pending_approvals, name='pending_approvals'),
    path('admin/<int:booking_id>/approve/', admin_approve_booking, name='admin_approve_booking'),
    
    # Utility endpoints
    path('conflicts/', booking_conflicts, name='booking_conflicts'),
]