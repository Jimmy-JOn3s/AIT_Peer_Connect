import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints, route } from '../../environments/api-endpoints';

export interface AdminDiscussion {
  id: number;
  title: string;
  content: string;
  group: number;
  created_by: number;
  is_pinned: boolean;
  created_at?: string;
  updated_at?: string;
  comment_count?: number;
}

export interface Comment {
  id: number;
  discussion: number;
  user: number;
  content: string;
  is_approved: boolean;
  created_at?: string;
}

export interface DiscussionStats {
  total_discussions: number;
  pinned_discussions: number;
  total_comments: number;
  pending_comments: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminDiscussionService {
  private discussionsUrl = endpoints.discussions;

  constructor(private http: HttpClient) {}

  /**
   * Get all discussions
   */
  getAllDiscussions(params?: { group?: number; is_pinned?: boolean }): Observable<AdminDiscussion[]> {
    let httpParams = new HttpParams();
    if (params?.group) {
      httpParams = httpParams.set('group', params.group.toString());
    }
    if (params?.is_pinned !== undefined) {
      httpParams = httpParams.set('is_pinned', params.is_pinned.toString());
    }
    return this.http.get<AdminDiscussion[]>(this.discussionsUrl + '/', { params: httpParams });
  }

  /**
   * Get discussion by ID
   */
  getDiscussionById(discussionId: number): Observable<AdminDiscussion> {
    return this.http.get<AdminDiscussion>(route(this.discussionsUrl, discussionId));
  }

  /**
   * Create a new discussion
   */
  createDiscussion(discussionData: Partial<AdminDiscussion>): Observable<AdminDiscussion> {
    return this.http.post<AdminDiscussion>(this.discussionsUrl + '/', discussionData);
  }

  /**
   * Update discussion
   */
  updateDiscussion(discussionId: number, discussionData: Partial<AdminDiscussion>): Observable<AdminDiscussion> {
    return this.http.put<AdminDiscussion>(route(this.discussionsUrl, discussionId), discussionData);
  }

  /**
   * Partially update discussion
   */
  patchDiscussion(discussionId: number, discussionData: Partial<AdminDiscussion>): Observable<AdminDiscussion> {
    return this.http.patch<AdminDiscussion>(route(this.discussionsUrl, discussionId), discussionData);
  }

  /**
   * Delete discussion
   */
  deleteDiscussion(discussionId: number): Observable<void> {
    return this.http.delete<void>(route(this.discussionsUrl, discussionId));
  }

  /**
   * Get discussion comments
   */
  getDiscussionComments(discussionId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(route(this.discussionsUrl, discussionId, 'comments'));
  }

  /**
   * Approve comment
   */
  approveComment(discussionId: number, commentId: number): Observable<Comment> {
    return this.http.post<Comment>(route(this.discussionsUrl, discussionId, 'comments', commentId, 'approve'), {});
  }

  /**
   * Delete comment
   */
  deleteComment(discussionId: number, commentId: number): Observable<void> {
    return this.http.delete<void>(route(this.discussionsUrl, discussionId, 'comments', commentId));
  }

  /**
   * Pin/unpin discussion
   */
  togglePinStatus(discussionId: number, isPinned: boolean): Observable<AdminDiscussion> {
    return this.http.patch<AdminDiscussion>(route(this.discussionsUrl, discussionId), { is_pinned: isPinned });
  }

  /**
   * Get discussion ratings
   */
  getDiscussionRatings(discussionId: number): Observable<any[]> {
    return this.http.get<any[]>(route(this.discussionsUrl, discussionId, 'ratings'));
  }
}
