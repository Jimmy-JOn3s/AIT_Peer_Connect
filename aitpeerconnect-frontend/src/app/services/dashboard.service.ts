import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

export interface UserDashboardStats {
  user_stats: {
    user_info: {
      username: string;
      email: string;
      role: string;
      program_department: string;
      academic_interests: string;
      member_since: string;
    };
  };
  group_stats: {
    total_groups_joined: number;
    groups_as_member: number;
    groups_as_admin: number;
    groups_as_mentor: number;
    groups_created: number;
    recent_groups: Array<{
      name: string;
      role: string;
      joined_date: string;
      subject_tags: string[];
    }>;
  };
  booking_stats: {
    total_bookings: number;
    upcoming_bookings: number;
    past_bookings: number;
    this_week_bookings: number;
    pending_bookings: number;
    confirmed_bookings: number;
    cancelled_bookings: number;
    completed_bookings: number;
  };
  booking_details: {
    recent_bookings: Array<{
      id: number;
      facility_name: string;
      facility_type: string;
      group_name: string;
      start_time: string;
      end_time: string;
      status: string;
      created_at: string;
    }>;
    upcoming_bookings: Array<{
      id: number;
      facility_name: string;
      facility_type: string;
      facility_location: string;
      group_name: string;
      start_time: string;
      end_time: string;
      status: string;
      days_until: number;
    }>;
  };
  feedback_stats: {
    total_feedback_given: number;
    average_rating_given: number;
  };
  notification_stats: {
    total_notifications: number;
    unread_notifications: number;
    recent_notifications: Array<{
      message: string;
      is_read: boolean;
      created_at: string;
    }>;
  };
  recent_activity: {
    bookings_last_30_days: number;
    groups_joined_last_30_days: number;
    feedback_given_last_30_days: number;
  };
  facility_stats: {
    most_used_facilities: Array<{
      facility_name: string;
      facility_type: string;
      booking_count: number;
    }>;
  };
}

export interface QuickStats {
  total_groups: number;
  total_bookings: number;
  upcoming_bookings: number;
  unread_notifications: number;
}

export interface SystemOverview {
  system_totals: {
    total_users: number;
    total_groups: number;
    total_facilities: number;
    total_bookings: number;
  };
  recent_activity: {
    new_users_this_week: number;
    new_groups_this_week: number;
    new_bookings_this_week: number;
  };
  booking_status_distribution: {
    [status: string]: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = endpoints.dashboard;

  constructor(private http: HttpClient) { }

  getUserDashboardStats(): Observable<UserDashboardStats> {
    return this.http.get<UserDashboardStats>(`${this.apiUrl}/stats/`);
  }

  getQuickStats(): Observable<QuickStats> {
    return this.http.get<QuickStats>(`${this.apiUrl}/quick-stats/`);
  }

  getSystemOverview(): Observable<SystemOverview> {
    return this.http.get<SystemOverview>(`${this.apiUrl}/system-overview/`);
  }
}