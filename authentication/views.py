from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import User
from .serializers import UserSerializer, UserListSerializer, CustomTokenObtainPairSerializer


class UserListCreateView(generics.ListCreateAPIView):
    """List all users or create a new user"""
    queryset = User.objects.all()
    
    def get_permissions(self):
        # Allow anyone to create a user (signup). Listing users requires authentication.
        if self.request.method == 'POST':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return UserListSerializer
        return UserSerializer


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a user"""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'pk'


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_users(request):
    """Search users by username, email, first_name, or last_name"""
    search_term = request.GET.get('q', '')
    if not search_term:
        return Response({"error": "Search term 'q' is required"}, status=status.HTTP_400_BAD_REQUEST)
    
    users = User.objects.filter(
        username__icontains=search_term
    ) | User.objects.filter(
        email__icontains=search_term
    ) | User.objects.filter(
        first_name__icontains=search_term
    ) | User.objects.filter(
        last_name__icontains=search_term
    )
    
    serializer = UserListSerializer(users, many=True)
    return Response({
        "users": serializer.data,
        "count": len(serializer.data),
        "search_term": search_term
    })


class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT token view with additional user info"""
    serializer_class = CustomTokenObtainPairSerializer
