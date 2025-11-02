from django.urls import path
from .views import FacilityListCreateView, FacilityDetailView, available_facilities, facility_feedback

urlpatterns = [
    # Facility endpoints
    path('', FacilityListCreateView.as_view(), name='facility_list_create'),
    path('<int:facility_id>/', FacilityDetailView.as_view(), name='facility_detail'),
    path('available/', available_facilities, name='available_facilities'),
    path('<int:facility_id>/feedback/', facility_feedback, name='facility_feedback'),
]