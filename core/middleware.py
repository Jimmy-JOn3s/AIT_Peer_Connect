"""
Middleware for automatic audit logging of API requests
"""
import json
from django.utils.deprecation import MiddlewareMixin
from core.models import AuditLog


class AuditLogMiddleware(MiddlewareMixin):
    """
    Middleware to automatically log all API requests to the audit log.
    Captures request details, user info, and response status.
    """
    
    # Endpoints to exclude from logging (to avoid noise)
    EXCLUDED_PATHS = [
        '/api/utilities/ping/',
        '/api/utilities/health/',
        '/admin/jsi18n/',
    ]
    
    # Sensitive fields to sanitize from request data
    SENSITIVE_FIELDS = ['password', 'password_hash', 'token', 'secret', 'api_key']
    
    def __init__(self, get_response):
        self.get_response = get_response
        super().__init__(get_response)
    
    def process_request(self, request):
        """Store request start time and user info"""
        # User will be populated by AuthenticationMiddleware which runs before us
        # For DRF views with JWT, the user is populated during view dispatch
        request._audit_log_data = {
            'endpoint': request.path,
            'method': request.method,
            'ip': self.get_client_ip(request),
            'user_agent': request.META.get('HTTP_USER_AGENT', '')[:500],
        }
        return None
    
    def process_response(self, request, response):
        """Log the request after processing"""
        # Skip if path is excluded or not an API call
        if not self.should_log_request(request):
            return response
        
        # Get stored request data
        audit_data = getattr(request, '_audit_log_data', {})
        
        # Get the authenticated user (check at response time to capture JWT auth)
        user = None
        if hasattr(request, 'user') and request.user.is_authenticated:
            user = request.user
        
        # Determine action type based on method and path
        action_type = self.determine_action_type(request, response)
        
        # Get request data (sanitized)
        request_data = self.get_request_data(request)
        
        # Extract resource info from path
        resource_type, resource_id = self.extract_resource_info(request.path)
        
        # Create audit log entry
        try:
            AuditLog.objects.create(
                user=user,
                action_type=action_type,
                endpoint=audit_data.get('endpoint', '')[:500],
                request_method=audit_data.get('method', ''),
                ip_address=audit_data.get('ip'),
                user_agent=audit_data.get('user_agent', ''),
                resource_type=resource_type,
                resource_id=resource_id,
                request_data=json.dumps(request_data)[:5000] if request_data else '',
                response_status=response.status_code,
                is_success=200 <= response.status_code < 400,
                description=self.generate_description(request, action_type, user),
            )
        except Exception as e:
            # Don't break the request if audit logging fails
            print(f"Audit log error: {str(e)}")
        
        return response
    
    def should_log_request(self, request):
        """Determine if this request should be logged"""
        # Skip excluded paths
        if any(request.path.startswith(path) for path in self.EXCLUDED_PATHS):
            return False
        
        # Only log API calls
        if not request.path.startswith('/api/'):
            return False
        
        return True
    
    def get_client_ip(self, request):
        """Extract client IP address from request"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip
    
    def determine_action_type(self, request, response):
        """Determine the action type based on the request"""
        path = request.path
        method = request.method
        
        # Authentication actions
        if 'auth/token/' in path or 'auth/login' in path:
            return 'auth.login'
        if 'auth/logout' in path:
            return 'auth.logout'
        if 'auth/token/refresh' in path:
            return 'auth.token_refresh'
        if 'auth/register' in path or ('auth/users' in path and method == 'POST'):
            return 'auth.register'
        
        # Resource-based actions
        if 'booking' in path:
            if method == 'POST': return 'booking.create'
            if method in ['PUT', 'PATCH']: return 'booking.update'
            if method == 'DELETE': return 'booking.delete'
        
        if 'facilit' in path:
            if method == 'POST': return 'facility.create'
            if method in ['PUT', 'PATCH']: return 'facility.update'
            if method == 'DELETE': return 'facility.delete'
        
        if 'group' in path:
            if 'join' in path: return 'group.join'
            if 'leave' in path: return 'group.leave'
            if method == 'POST': return 'group.create'
            if method in ['PUT', 'PATCH']: return 'group.update'
            if method == 'DELETE': return 'group.delete'
        
        if 'discussion' in path:
            if method == 'POST': return 'discussion.create'
            if method in ['PUT', 'PATCH']: return 'discussion.update'
            if method == 'DELETE': return 'discussion.delete'
        
        if 'notification' in path and method == 'POST':
            return 'notification.create'
        
        if 'feedback' in path:
            if method == 'POST': return 'feedback.create'
            if method in ['PUT', 'PATCH']: return 'feedback.update'
        
        if 'user' in path:
            if method == 'POST': return 'user.create'
            if method in ['PUT', 'PATCH']: return 'user.update'
            if method == 'DELETE': return 'user.delete'
        
        # Generic API method types
        method_map = {
            'GET': 'api.get',
            'POST': 'api.post',
            'PUT': 'api.put',
            'PATCH': 'api.patch',
            'DELETE': 'api.delete',
        }
        return method_map.get(method, 'other')
    
    def extract_resource_info(self, path):
        """Extract resource type and ID from the path"""
        resource_type = ''
        resource_id = ''
        
        # Extract resource type from path
        parts = path.strip('/').split('/')
        if len(parts) >= 2:
            # Usually /api/resource_type/id/
            resource_type = parts[1] if parts[0] == 'api' else parts[0]
            
            # Try to find a numeric or UUID-like ID in the path
            for part in parts[2:]:
                if part.isdigit() or (len(part) > 8 and '-' in part):
                    resource_id = part
                    break
        
        return resource_type[:100], resource_id[:100]
    
    def get_request_data(self, request):
        """Get and sanitize request data"""
        data = {}
        
        try:
            # GET parameters
            if request.GET:
                data['query_params'] = dict(request.GET)
            
            # POST/PUT/PATCH body
            if request.method in ['POST', 'PUT', 'PATCH']:
                if hasattr(request, 'body') and request.body:
                    try:
                        body_data = json.loads(request.body.decode('utf-8'))
                        data['body'] = self.sanitize_data(body_data)
                    except (json.JSONDecodeError, UnicodeDecodeError):
                        # If not JSON, store content type instead
                        data['content_type'] = request.content_type
        except Exception:
            pass
        
        return data
    
    def sanitize_data(self, data):
        """Remove sensitive fields from data"""
        if isinstance(data, dict):
            return {
                k: '***REDACTED***' if k.lower() in self.SENSITIVE_FIELDS else self.sanitize_data(v)
                for k, v in data.items()
            }
        elif isinstance(data, list):
            return [self.sanitize_data(item) for item in data]
        return data
    
    def generate_description(self, request, action_type, user=None):
        """Generate a human-readable description"""
        # Use the passed user parameter which is checked at response time
        user_str = user.username if user and user.is_authenticated else 'Anonymous'
        method = request.method
        path = request.path
        
        action_name = dict(AuditLog.ACTION_TYPES).get(action_type, action_type)
        
        return f"{user_str} performed {action_name} via {method} {path}"[:500]
