import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

export interface BookingSlot {
  time_slot: string;
  start_time: string;
  end_time: string;
  booked_by: string;
}

export interface Facility {
  facility_id?: number;
  name: string;
  type: 'room' | 'lab' | 'library' | 'conference' | 'other';
  capacity: number;
  location: string;
  available_now?: boolean;
  current_slot?: string;
  booked_by?: string;
  redis_sync?: boolean;
  todays_bookings?: BookingSlot[];
  total_bookings_today?: number;
  created_at?: string;
  updated_at?: string;
}

export interface FacilityResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Facility[];
}

@Injectable({
  providedIn: 'root'
})
export class FacilityService {
  private apiUrl = endpoints.facilities;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    });
  }

  // Get all facilities
  getFacilities(): Observable<Facility[]> {
    return this.http.get<Facility[]>(this.apiUrl + '/', {
      headers: this.getHeaders()
    });
  }

  // Get available facilities
  getAvailableFacilities(): Observable<{available_facilities: Facility[], count: number, timestamp: string}> {
    return this.http.get<{available_facilities: Facility[], count: number, timestamp: string}>(`${this.apiUrl}/available/`, {
      headers: this.getHeaders()
    });
  }

  // Get a specific facility by ID
  getFacility(id: number): Observable<Facility> {
    return this.http.get<Facility>(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Create a new facility (admin only)
  createFacility(facility: Facility): Observable<Facility> {
    return this.http.post<Facility>(this.apiUrl + '/', facility, {
      headers: this.getHeaders()
    });
  }

  // Update an existing facility (admin only)
  updateFacility(id: number, facility: Facility): Observable<Facility> {
    return this.http.put<Facility>(`${this.apiUrl}/${id}/`, facility, {
      headers: this.getHeaders()
    });
  }

  // Delete a facility (admin only)
  deleteFacility(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Get facility feedback
  getFacilityFeedback(facilityId: number): Observable<{facility: string, feedback: any[], count: number, average_rating: number}> {
    return this.http.get<{facility: string, feedback: any[], count: number, average_rating: number}>(`${this.apiUrl}/${facilityId}/feedback/`, {
      headers: this.getHeaders()
    });
  }
}