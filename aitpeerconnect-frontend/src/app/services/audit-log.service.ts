import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

/**
 * Audit log entry interface
 */
export interface AuditLog {
  log_id: number;
  user: number | null;
  user_username: string | null;
  user_email: string | null;
  action_type: string;
  action_type_display: string;
  endpoint: string;
  request_method: string;
  ip_address: string | null;
  user_agent: string;
  resource_type: string;
  resource_id: string;
  description: string;
  request_data: string;
  request_data_json: any;
  response_status: number | null;
  is_success: boolean;
  error_message: string;
  timestamp: string;
  created_at: string;
  updated_at: string;
}

/**
 * Paginated response for audit logs
 */
export interface AuditLogResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AuditLog[];
}

/**
 * Filter options for audit logs
 */
export interface AuditLogFilter {
  user_id?: number;
  username?: string;
  email?: string;
  action_type?: string;
  request_method?: string;
  endpoint?: string;
  resource_type?: string;
  resource_id?: string;
  ip_address?: string;
  is_success?: boolean;
  response_status?: number;
  timestamp_after?: string;
  timestamp_before?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

/**
 * Audit log statistics
 */
export interface AuditLogStats {
  total_logs: number;
  success_count: number;
  failure_count: number;
  success_rate: number;
  logs_by_action_type: Array<{ action_type: string; count: number }>;
  logs_by_user: Array<{ user__username: string; user__email: string; count: number }>;
  last_24h_activity: number;
  last_24h_failures: number;
}

/**
 * Action type options for filtering
 */
export const ACTION_TYPES = [
  { value: 'auth.login', label: 'User Login' },
  { value: 'auth.logout', label: 'User Logout' },
  { value: 'auth.register', label: 'User Registration' },
  { value: 'auth.token_refresh', label: 'Token Refresh' },
  { value: 'user.create', label: 'User Created' },
  { value: 'user.update', label: 'User Updated' },
  { value: 'user.delete', label: 'User Deleted' },
  { value: 'booking.create', label: 'Booking Created' },
  { value: 'booking.update', label: 'Booking Updated' },
  { value: 'booking.delete', label: 'Booking Deleted' },
  { value: 'facility.create', label: 'Facility Created' },
  { value: 'facility.update', label: 'Facility Updated' },
  { value: 'facility.delete', label: 'Facility Deleted' },
  { value: 'group.create', label: 'Group Created' },
  { value: 'group.update', label: 'Group Updated' },
  { value: 'group.delete', label: 'Group Deleted' },
  { value: 'group.join', label: 'Joined Group' },
  { value: 'group.leave', label: 'Left Group' },
  { value: 'discussion.create', label: 'Discussion Created' },
  { value: 'discussion.update', label: 'Discussion Updated' },
  { value: 'discussion.delete', label: 'Discussion Deleted' },
  { value: 'notification.create', label: 'Notification Created' },
  { value: 'feedback.create', label: 'Feedback Created' },
  { value: 'feedback.update', label: 'Feedback Updated' },
  { value: 'api.get', label: 'API GET Request' },
  { value: 'api.post', label: 'API POST Request' },
  { value: 'api.put', label: 'API PUT Request' },
  { value: 'api.patch', label: 'API PATCH Request' },
  { value: 'api.delete', label: 'API DELETE Request' },
  { value: 'other', label: 'Other Action' },
];

/**
 * Service for managing audit logs (admin only)
 */
@Injectable({
  providedIn: 'root',
})
export class AuditLogService {
  private apiUrl = `${endpoints.core}/audit-logs`;

  constructor(private http: HttpClient) {}

  /**
   * Get audit logs with optional filters
   */
  getAuditLogs(filters?: AuditLogFilter): Observable<AuditLogResponse> {
    let params = new HttpParams();

    if (filters) {
      Object.keys(filters).forEach((key) => {
        const value = filters[key as keyof AuditLogFilter];
        if (value !== undefined && value !== null && value !== '') {
          params = params.set(key, value.toString());
        }
      });
    }

    return this.http.get<AuditLogResponse>(`${this.apiUrl}/`, { params });
  }

  /**
   * Get audit log statistics
   */
  getStats(): Observable<AuditLogStats> {
    return this.http.get<AuditLogStats>(`${this.apiUrl}/stats/`);
  }

  /**
   * Export audit logs as JSON (client-side)
   */
  exportAuditLogs(logs: AuditLog[]): void {
    const dataStr = JSON.stringify(logs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Export audit logs as CSV (client-side)
   */
  exportAuditLogsCSV(logs: AuditLog[]): void {
    const headers = [
      'Log ID',
      'Timestamp',
      'User',
      'Email',
      'Action',
      'Method',
      'Endpoint',
      'IP Address',
      'Status',
      'Success',
      'Description',
    ];

    const rows = logs.map((log) => [
      log.log_id,
      log.timestamp,
      log.user_username || 'Anonymous',
      log.user_email || '',
      log.action_type_display,
      log.request_method,
      log.endpoint,
      log.ip_address || '',
      log.response_status,
      log.is_success ? 'Yes' : 'No',
      log.description.replace(/"/g, '""'), // Escape quotes
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const dataBlob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
