from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import UserListCreateView, UserDetailView, search_users, CustomTokenObtainPairView, logout_view
from bookings.views import user_bookings

urlpatterns = [
    # JWT token endpoints
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', logout_view, name='logout'),
    
    # User endpoints
    path('users/', UserListCreateView.as_view(), name='user_list_create'),
    path('users/<int:pk>/', UserDetailView.as_view(), name='user_detail'),
    path('users/<int:user_id>/bookings/', user_bookings, name='user_bookings'),
    path('users/search/', search_users, name='search_users'),
]