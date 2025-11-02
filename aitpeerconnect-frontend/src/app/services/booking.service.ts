import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

export interface Booking {
  booking_id?: number;
  facility: number;
  facility_name?: string;
  user?: number;
  user_username?: string;
  group?: number | null;
  group_name?: string;
  start_time: string;
  end_time: string;
  duration_hours?: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  created_at?: string;
  updated_at?: string;
}

export interface BookingResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Booking[];
}

export interface UserBookingsResponse {
  user: string;
  bookings: Booking[];
  count: number;
}

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = endpoints.bookings;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    });
  }

  // Get all bookings
  getBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(this.apiUrl + '/', {
      headers: this.getHeaders()
    });
  }

  // Get a specific booking by ID
  getBooking(id: number): Observable<Booking> {
    return this.http.get<Booking>(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Create a new booking
  createBooking(booking: Booking): Observable<Booking> {
    return this.http.post<Booking>(this.apiUrl + '/', booking, {
      headers: this.getHeaders()
    });
  }

  // Update an existing booking
  updateBooking(id: number, booking: Booking): Observable<Booking> {
    return this.http.put<Booking>(`${this.apiUrl}/${id}/`, booking, {
      headers: this.getHeaders()
    });
  }

  // Update booking status
  updateBookingStatus(id: number, status: 'pending' | 'confirmed' | 'cancelled' | 'completed'): Observable<Booking> {
    return this.http.patch<Booking>(`${this.apiUrl}/${id}/status/`, { status }, {
      headers: this.getHeaders()
    });
  }

  // Cancel a booking (convenience method)
  cancelBooking(id: number): Observable<Booking> {
    return this.updateBookingStatus(id, 'cancelled');
  }

  // Get bookings for a specific user
  getUserBookings(userId: number): Observable<UserBookingsResponse> {
    return this.http.get<UserBookingsResponse>(`${endpoints.users}/${userId}/bookings/`, {
      headers: this.getHeaders()
    });
  }

  // Get current user's bookings (convenience method)
  getMyBookings(): Observable<UserBookingsResponse> {
    const currentUserId = localStorage.getItem('current_user_id');
    if (!currentUserId) {
      throw new Error('User not authenticated');
    }
    return this.getUserBookings(Number(currentUserId));
  }

  // Delete a booking
  deleteBooking(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Admin: Get all bookings with filters
  getAdminBookings(filters?: {
    status?: string;
    facility_id?: string;
    group_id?: string;
    user_id?: string;
    from_date?: string;
    to_date?: string;
  }): Observable<{bookings: any[], count: number, filters_applied: any}> {
    let url = `${this.apiUrl}/admin/all/`;
    
    if (filters) {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.facility_id) params.append('facility_id', filters.facility_id);
      if (filters.group_id) params.append('group_id', filters.group_id);
      if (filters.user_id) params.append('user_id', filters.user_id);
      if (filters.from_date) params.append('from_date', filters.from_date);
      if (filters.to_date) params.append('to_date', filters.to_date);
      
      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    return this.http.get<{bookings: any[], count: number, filters_applied: any}>(url, {
      headers: this.getHeaders()
    });
  }
}