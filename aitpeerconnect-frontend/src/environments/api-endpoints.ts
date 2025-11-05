// Centralized API endpoints configuration
// Export a base API path and a set of common endpoints used across the app.
// Updated to match Django URL structure from AITPeerConnect/urls.py
export const API_BASE = '/api';

export const endpoints = {
  // Authentication endpoints (JWT tokens, user management)
  auth: `${API_BASE}/auth`,
  token: `${API_BASE}/auth/token`, // JWT token endpoint under auth/
  users: `${API_BASE}/auth/users`, // User management under auth/
  
  // Main app endpoints
  bookings: `${API_BASE}/bookings`,
  dashboard: `${API_BASE}/dashboard`,
  discussions: `${API_BASE}/discussions`,
  facilities: `${API_BASE}/facilities`,
  groups: `${API_BASE}/groups`,
  notifications: `${API_BASE}/notifications`,
  
  // Core endpoints (audit logs, feedback)
  core: `${API_BASE}/core`,
  
  // Utility endpoints (ping, health check, migrations)
  utilities: `${API_BASE}`, // utilities URLs are at the root of /api/
};

/**
 * Helper to join an endpoint with additional path segments and preserve trailing slash when needed.
 * Example: route(endpoints.bookings, '123', 'status') -> '/api/bookings/123/status'
 */
export function route(base: string, ...segments: Array<string | number>) {
  const joined = [base.replace(/\/+$/, '')]
    .concat(segments.map(s => String(s).replace(/^\/+|\/+$/g, '')))
    .join('/');
  return joined + '/';
}
