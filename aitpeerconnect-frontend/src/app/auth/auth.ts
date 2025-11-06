import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

interface TokenResponse {
  access: string;
  refresh?: string;
}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private tokenKey = 'access_token';
  private refreshKey = 'refresh_token';
  // Use centralized API endpoints. endpoints.token is the JWT token route.
  private tokenUrl = endpoints.token;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(this.tokenUrl + '/', { email, password })
      .pipe(tap(res => {
        if (res.access) {
          localStorage.setItem(this.tokenKey, res.access);
          // Try to decode JWT to extract user id and store it for client-side use
          try {
            const payload = JSON.parse(atob(res.access.split('.')[1]));
            console.log('JWT Payload decoded:', payload); // Debug log
            
            if (payload.user_id) {
              localStorage.setItem('current_user_id', String(payload.user_id));
              console.log('Stored user_id:', payload.user_id);
            }
            if (payload.username) {
              localStorage.setItem('current_username', payload.username);
              console.log('Stored username:', payload.username);
            }
            if (payload.role) {
              localStorage.setItem('current_user_role', payload.role);
              console.log('Stored role:', payload.role);
            } else {
              console.warn('No role found in JWT payload!');
            }
          } catch (e) {
            console.error('Error decoding JWT token:', e);
          }
        }
        if (res.refresh) {
          localStorage.setItem(this.refreshKey, res.refresh);
        }
      }));
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshKey);
    localStorage.removeItem('current_user_id');
    localStorage.removeItem('current_username');
    localStorage.removeItem('current_user_role');
    localStorage.removeItem('admin_mode'); // Clear admin mode on logout
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getCurrentUserId(): number | null {
    const v = localStorage.getItem('current_user_id');
    return v ? Number(v) : null;
  }

  getCurrentUserRole(): string | null {
    return localStorage.getItem('current_user_role');
  }

  getCurrentUsername(): string | null {
    return localStorage.getItem('current_username');
  }

  isAdmin(): boolean {
    return this.getCurrentUserRole() === 'admin';
  }

  isLoggedIn(): boolean {
    return !!this.getAccessToken();
  }
}
