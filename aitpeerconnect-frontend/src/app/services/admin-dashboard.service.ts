import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

export interface DashboardStats {
  total_users: number;
  total_groups: number;
  total_facilities: number;
  total_bookings: number;
  total_discussions: number;
  total_feedback: number;
  pending_bookings: number;
  pending_comments: number;
  active_groups: number;
  available_facilities: number;
}

export interface SystemOverview {
  users: {
    total: number;
    admins: number;
    new_this_month: number;
  };
  groups: {
    total: number;
    active: number;
    total_members: number;
  };
  facilities: {
    total: number;
    available: number;
    total_bookings: number;
  };
  discussions: {
    total: number;
    total_comments: number;
    pending_comments: number;
  };
  feedback: {
    total: number;
    average_rating: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AdminDashboardService {
  private dashboardUrl = endpoints.dashboard;

  constructor(private http: HttpClient) {}

  /**
   * Get system overview statistics
   */
  getSystemOverview(): Observable<SystemOverview> {
    return this.http.get<SystemOverview>(`${this.dashboardUrl}/system-overview/`);
  }

  /**
   * Get quick stats for admin dashboard
   */
  getQuickStats(): Observable<any> {
    return this.http.get<any>(`${this.dashboardUrl}/quick-stats/`);
  }

  /**
   * Get user dashboard stats (for regular users)
   */
  getUserDashboardStats(): Observable<any> {
    return this.http.get<any>(`${this.dashboardUrl}/stats/`);
  }
}
