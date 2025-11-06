from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import User
from .serializers import UserSerializer, UserListSerializer, CustomTokenObtainPairSerializer
from core.models import AuditLog


def get_client_ip(request):
    """Extract client IP address from request"""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        ip = request.META.get('REMOTE_ADDR')
    return ip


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
    
    def perform_create(self, serializer):
        """Create user and log the registration"""
        user = serializer.save()
        
        # Log user registration
        AuditLog.objects.create(
            user=user,
            action_type='auth.register',
            endpoint=self.request.path,
            request_method='POST',
            ip_address=get_client_ip(self.request),
            user_agent=self.request.META.get('HTTP_USER_AGENT', '')[:500],
            resource_type='user',
            resource_id=str(user.id),
            description=f"New user registered: {user.username}",
            response_status=201,
            is_success=True
        )


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a user"""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'pk'
    
    def perform_update(self, serializer):
        """Update user and log the action"""
        user = serializer.save()
        
        # Log user update
        AuditLog.objects.create(
            user=self.request.user,
            action_type='user.update',
            endpoint=self.request.path,
            request_method=self.request.method,
            ip_address=get_client_ip(self.request),
            user_agent=self.request.META.get('HTTP_USER_AGENT', '')[:500],
            resource_type='user',
            resource_id=str(user.id),
            description=f"User {self.request.user.username} updated user profile for {user.username}",
            response_status=200,
            is_success=True
        )
    
    def perform_destroy(self, instance):
        """Delete user and log the action"""
        user_id = instance.id
        username = instance.username
        
        # Log user deletion
        AuditLog.objects.create(
            user=self.request.user,
            action_type='user.delete',
            endpoint=self.request.path,
            request_method='DELETE',
            ip_address=get_client_ip(self.request),
            user_agent=self.request.META.get('HTTP_USER_AGENT', '')[:500],
            resource_type='user',
            resource_id=str(user_id),
            description=f"User {self.request.user.username} deleted user {username}",
            response_status=204,
            is_success=True
        )
        
        instance.delete()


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
    """Custom JWT token view with additional user info and audit logging"""
    serializer_class = CustomTokenObtainPairSerializer
    
    def post(self, request, *args, **kwargs):
        """Handle login and log the action"""
        response = super().post(request, *args, **kwargs)
        
        # Log successful login
        if response.status_code == 200:
            # Get user from email (since that's the USERNAME_FIELD)
            email = request.data.get('email')
            try:
                user = User.objects.get(email=email)
                AuditLog.objects.create(
                    user=user,
                    action_type='auth.login',
                    endpoint=request.path,
                    request_method='POST',
                    ip_address=get_client_ip(request),
                    user_agent=request.META.get('HTTP_USER_AGENT', '')[:500],
                    description=f"User {user.username} logged in successfully",
                    response_status=200,
                    is_success=True
                )
            except User.DoesNotExist:
                pass
        else:
            # Log failed login attempt
            email = request.data.get('email', 'unknown')
            AuditLog.objects.create(
                user=None,
                action_type='auth.login',
                endpoint=request.path,
                request_method='POST',
                ip_address=get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:500],
                description=f"Failed login attempt for email: {email}",
                response_status=response.status_code,
                is_success=False,
                error_message="Invalid credentials"
            )
        
        return response


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Logout endpoint to log user logout action"""
    user = request.user
    
    # Log logout
    AuditLog.objects.create(
        user=user,
        action_type='auth.logout',
        endpoint=request.path,
        request_method='POST',
        ip_address=get_client_ip(request),
        user_agent=request.META.get('HTTP_USER_AGENT', '')[:500],
        description=f"User {user.username} logged out",
        response_status=200,
        is_success=True
    )
    
    return Response({
        "message": "Logged out successfully",
        "user": user.username
    }, status=status.HTTP_200_OK)
