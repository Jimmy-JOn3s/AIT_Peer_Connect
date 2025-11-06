import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

export interface Discussion {
  id?: number;
  group: number;
  title: string;
  body: string;
  author?: number;
  author_username?: string;
  status: 'draft' | 'published';
  comment_count?: number;
  average_rating?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface Comment {
  id?: number;
  discussion?: number;
  author?: number;
  author_username?: string;
  body: string;
  is_approved?: boolean;
  created_at?: string;
}

export interface DiscussionRating {
  id?: number;
  discussion: number;
  user?: number;
  user_username?: string;
  rating: number;
  created_at?: string;
}

export interface DiscussionRatingsResponse {
  discussion: string;
  average_rating: number | null;
  ratings: DiscussionRating[];
}

@Injectable({
  providedIn: 'root'
})
export class DiscussionService {
  private apiUrl = endpoints.discussions;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    });
  }

  // Get all discussions (optionally filtered by group)
  getDiscussions(groupId?: number): Observable<Discussion[]> {
    const url = groupId 
      ? `${this.apiUrl}/?group=${groupId}` 
      : `${this.apiUrl}/`;
    return this.http.get<Discussion[]>(url, {
      headers: this.getHeaders()
    });
  }

  // Get a specific discussion by ID
  getDiscussion(id: number): Observable<Discussion> {
    return this.http.get<Discussion>(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Create a new discussion
  createDiscussion(discussion: Discussion): Observable<Discussion> {
    return this.http.post<Discussion>(`${this.apiUrl}/`, discussion, {
      headers: this.getHeaders()
    });
  }

  // Update an existing discussion
  updateDiscussion(id: number, discussion: Partial<Discussion>): Observable<Discussion> {
    return this.http.patch<Discussion>(`${this.apiUrl}/${id}/`, discussion, {
      headers: this.getHeaders()
    });
  }

  // Get comments for a discussion
  getComments(discussionId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.apiUrl}/${discussionId}/comments/`, {
      headers: this.getHeaders()
    });
  }

  // Create a comment on a discussion
  createComment(discussionId: number, body: string): Observable<Comment> {
    return this.http.post<Comment>(`${this.apiUrl}/${discussionId}/comments/`, 
      { body }, 
      {
        headers: this.getHeaders()
      }
    );
  }

  // Approve a comment (admin/group creator only)
  approveComment(discussionId: number, commentId: number): Observable<{message: string, comment: Comment}> {
    return this.http.post<{message: string, comment: Comment}>(
      `${this.apiUrl}/${discussionId}/comments/${commentId}/approve/`, 
      {}, 
      {
        headers: this.getHeaders()
      }
    );
  }

  // Rate a discussion
  rateDiscussion(discussionId: number, rating: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/ratings/create/`, 
      { discussion: discussionId, rating }, 
      {
        headers: this.getHeaders()
      }
    );
  }

  // Get ratings for a discussion
  getDiscussionRatings(discussionId: number): Observable<DiscussionRatingsResponse> {
    return this.http.get<DiscussionRatingsResponse>(`${this.apiUrl}/${discussionId}/ratings/`, {
      headers: this.getHeaders()
    });
  }

  // Delete a discussion (admin only)
  deleteDiscussion(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Delete a comment (admin only)
  deleteComment(discussionId: number, commentId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${discussionId}/comments/${commentId}/`, {
      headers: this.getHeaders()
    });
  }
}
