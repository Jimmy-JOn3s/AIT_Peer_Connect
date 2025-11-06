import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints, route } from '../../environments/api-endpoints';

export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  created_at?: string;
  updated_at?: string;
}

export interface UserStats {
  total_users: number;
  admin_users: number;
  regular_users: number;
  new_users_this_month: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminUserService {
  private usersUrl = endpoints.users;

  constructor(private http: HttpClient) {}

  /**
   * Get all users (admin only)
   */
  getAllUsers(params?: { page?: number; search?: string; role?: string }): Observable<any> {
    let httpParams = new HttpParams();
    if (params?.page) {
      httpParams = httpParams.set('page', params.page.toString());
    }
    if (params?.search) {
      httpParams = httpParams.set('search', params.search);
    }
    if (params?.role) {
      httpParams = httpParams.set('role', params.role);
    }
    return this.http.get<any>(this.usersUrl + '/', { params: httpParams });
  }

  /**
   * Get user by ID
   */
  getUserById(userId: number): Observable<User> {
    return this.http.get<User>(route(this.usersUrl, userId));
  }

  /**
   * Create a new user
   */
  createUser(userData: Partial<User> & { password: string }): Observable<User> {
    return this.http.post<User>(this.usersUrl + '/', userData);
  }

  /**
   * Update user
   */
  updateUser(userId: number, userData: Partial<User>): Observable<User> {
    return this.http.put<User>(route(this.usersUrl, userId), userData);
  }

  /**
   * Partially update user
   */
  patchUser(userId: number, userData: Partial<User>): Observable<User> {
    return this.http.patch<User>(route(this.usersUrl, userId), userData);
  }

  /**
   * Delete user
   */
  deleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(route(this.usersUrl, userId));
  }

  /**
   * Search users
   */
  searchUsers(query: string): Observable<User[]> {
    return this.http.get<User[]>(`${this.usersUrl}/search/`, {
      params: { q: query }
    });
  }

  /**
   * Get user's bookings
   */
  getUserBookings(userId: number): Observable<any[]> {
    return this.http.get<any[]>(route(this.usersUrl, userId, 'bookings'));
  }

  /**
   * Change user role
   */
  changeUserRole(userId: number, role: string): Observable<User> {
    return this.http.patch<User>(route(this.usersUrl, userId), { role });
  }
}
