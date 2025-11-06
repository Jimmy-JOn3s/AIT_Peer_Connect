import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints, route } from '../../environments/api-endpoints';

export interface Feedback {
  id: number;
  user: number;
  facility: number;
  rating: number;
  comment: string;
  created_at?: string;
}

export interface FeedbackStats {
  total_feedback: number;
  average_rating: number;
  feedback_by_facility: { [key: string]: number };
  recent_feedback: Feedback[];
}

@Injectable({
  providedIn: 'root'
})
export class AdminFeedbackService {
  private coreUrl = endpoints.core;

  constructor(private http: HttpClient) {}

  /**
   * Get all feedback
   */
  getAllFeedback(params?: { facility?: number; rating?: number }): Observable<Feedback[]> {
    let httpParams = new HttpParams();
    if (params?.facility) {
      httpParams = httpParams.set('facility', params.facility.toString());
    }
    if (params?.rating) {
      httpParams = httpParams.set('rating', params.rating.toString());
    }
    return this.http.get<Feedback[]>(`${this.coreUrl}/feedback/`, { params: httpParams });
  }

  /**
   * Get feedback by ID
   */
  getFeedbackById(feedbackId: number): Observable<Feedback> {
    return this.http.get<Feedback>(`${this.coreUrl}/feedback/${feedbackId}/`);
  }

  /**
   * Delete feedback
   */
  deleteFeedback(feedbackId: number): Observable<void> {
    return this.http.delete<void>(`${this.coreUrl}/feedback/${feedbackId}/`);
  }

  /**
   * Get feedback for a specific facility
   */
  getFacilityFeedback(facilityId: number): Observable<Feedback[]> {
    return this.http.get<Feedback[]>(`${endpoints.facilities}/${facilityId}/feedback/`);
  }
}
