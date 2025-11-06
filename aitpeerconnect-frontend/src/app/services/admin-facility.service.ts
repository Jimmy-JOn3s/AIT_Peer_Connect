import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints, route } from '../../environments/api-endpoints';

export interface AdminFacility {
  id: number;
  name: string;
  type: string;
  capacity: number;
  location: string;
  available: boolean;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FacilityStats {
  total_facilities: number;
  available_facilities: number;
  total_bookings: number;
  facility_types: { [key: string]: number };
}

@Injectable({
  providedIn: 'root'
})
export class AdminFacilityService {
  private facilitiesUrl = endpoints.facilities;
  private coreUrl = endpoints.core;

  constructor(private http: HttpClient) {}

  /**
   * Get all facilities
   */
  getAllFacilities(params?: { type?: string; available?: boolean }): Observable<AdminFacility[]> {
    let httpParams = new HttpParams();
    if (params?.type) {
      httpParams = httpParams.set('type', params.type);
    }
    if (params?.available !== undefined) {
      httpParams = httpParams.set('available', params.available.toString());
    }
    return this.http.get<AdminFacility[]>(this.facilitiesUrl + '/', { params: httpParams });
  }

  /**
   * Get facility by ID
   */
  getFacilityById(facilityId: number): Observable<AdminFacility> {
    return this.http.get<AdminFacility>(route(this.facilitiesUrl, facilityId));
  }

  /**
   * Create a new facility
   */
  createFacility(facilityData: Partial<AdminFacility>): Observable<AdminFacility> {
    return this.http.post<AdminFacility>(this.facilitiesUrl + '/', facilityData);
  }

  /**
   * Update facility
   */
  updateFacility(facilityId: number, facilityData: Partial<AdminFacility>): Observable<AdminFacility> {
    return this.http.put<AdminFacility>(route(this.facilitiesUrl, facilityId), facilityData);
  }

  /**
   * Partially update facility
   */
  patchFacility(facilityId: number, facilityData: Partial<AdminFacility>): Observable<AdminFacility> {
    return this.http.patch<AdminFacility>(route(this.facilitiesUrl, facilityId), facilityData);
  }

  /**
   * Delete facility
   */
  deleteFacility(facilityId: number): Observable<void> {
    return this.http.delete<void>(route(this.facilitiesUrl, facilityId));
  }

  /**
   * Get available facilities
   */
  getAvailableFacilities(): Observable<AdminFacility[]> {
    return this.http.get<AdminFacility[]>(`${this.facilitiesUrl}/available/`);
  }

  /**
   * Get facility feedback
   */
  getFacilityFeedback(facilityId: number): Observable<any[]> {
    return this.http.get<any[]>(route(this.facilitiesUrl, facilityId, 'feedback'));
  }

  /**
   * Toggle facility availability
   */
  toggleAvailability(facilityId: number, available: boolean): Observable<AdminFacility> {
    return this.http.patch<AdminFacility>(route(this.facilitiesUrl, facilityId), { available });
  }
}
