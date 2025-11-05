import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints } from '../../environments/api-endpoints';

export interface StudyGroup {
  group_id?: number;
  name: string;
  subject_tags: string;
  created_by?: number;
  created_by_username?: string;
  member_count?: number;
  average_rating?: number | null;
  discussion_count?: number;
  created_at?: string;
  updated_at?: string;
  members?: GroupMember[]; // Add members array
}

export interface GroupMember {
  id: number;
  user: number;
  username: string;
  group: number;
  group_name?: string;
  role_in_group: 'member' | 'admin' | 'mentor';
  created_at: string;
  updated_at: string;
}

export interface GroupRating {
  id?: number;
  group?: number;
  user?: number;
  user_username?: string;
  rating: number;
  comment?: string;
  created_at?: string;
}

export interface GroupRatingsResponse {
  group: string;
  average_rating: number | null;
  ratings: GroupRating[];
}

export interface StudyGroupResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: StudyGroup[];
}

@Injectable({
  providedIn: 'root'
})
export class StudyGroupService {
  private apiUrl = endpoints.groups;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    });
  }

  // Get all study groups
  getStudyGroups(): Observable<StudyGroup[]> {
    return this.http.get<StudyGroup[]>(this.apiUrl + '/', {
      headers: this.getHeaders()
    });
  }

  // Get a specific study group by ID
  getStudyGroup(id: number): Observable<StudyGroup> {
    return this.http.get<StudyGroup>(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Create a new study group
  createStudyGroup(group: StudyGroup): Observable<StudyGroup> {
    return this.http.post<StudyGroup>(this.apiUrl + '/', group, {
      headers: this.getHeaders()
    });
  }

  // Update an existing study group
  updateStudyGroup(id: number, group: StudyGroup): Observable<StudyGroup> {
    return this.http.put<StudyGroup>(`${this.apiUrl}/${id}/`, group, {
      headers: this.getHeaders()
    });
  }

  // Delete a study group
  deleteStudyGroup(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}/`, {
      headers: this.getHeaders()
    });
  }

  // Get group members for a specific group
  getGroupMembers(groupId: number): Observable<{group: string, members: GroupMember[], count: number}> {
    return this.http.get<{group: string, members: GroupMember[], count: number}>(`${endpoints.groups}/${groupId}/members/`, {
      headers: this.getHeaders()
    });
  }

  // Join a study group
  joinGroup(groupId: number): Observable<{message: string, membership: GroupMember}> {
    return this.http.post<{message: string, membership: GroupMember}>(`${endpoints.groups}/${groupId}/join/`, {}, {
      headers: this.getHeaders()
    });
  }

  // Leave a study group
  leaveGroup(groupId: number): Observable<{message: string}> {
    return this.http.post<{message: string}>(`${endpoints.groups}/${groupId}/leave/`, {}, {
      headers: this.getHeaders()
    });
  }

  // Check if current user is a member of a group
  checkMembership(groupId: number): Observable<{is_member: boolean, membership: GroupMember | null}> {
    return this.http.get<{is_member: boolean, membership: GroupMember | null}>(`${endpoints.groups}/${groupId}/membership/`, {
      headers: this.getHeaders()
    });
  }

  // Promote member to mentor
  promoteMemberToMentor(groupId: number, memberId: number): Observable<{message: string, membership: GroupMember}> {
    return this.http.post<{message: string, membership: GroupMember}>(`${endpoints.groups}/${groupId}/members/${memberId}/promote/`, {}, {
      headers: this.getHeaders()
    });
  }

  // Demote mentor to member
  demoteMentorToMember(groupId: number, memberId: number): Observable<{message: string, membership: GroupMember}> {
    return this.http.post<{message: string, membership: GroupMember}>(`${endpoints.groups}/${groupId}/members/${memberId}/demote/`, {}, {
      headers: this.getHeaders()
    });
  }

  // Update member role (generic method)
  updateMemberRole(groupId: number, memberId: number, newRole: 'member' | 'mentor'): Observable<{message: string, membership: GroupMember}> {
    return this.http.patch<{message: string, membership: GroupMember}>(`${endpoints.groups}/${groupId}/members/${memberId}/`, 
      { role_in_group: newRole }, 
      {
        headers: this.getHeaders()
      }
    );
  }

  // Rate a group
  rateGroup(groupId: number, rating: number, comment?: string): Observable<{message: string, rating: GroupRating}> {
    return this.http.post<{message: string, rating: GroupRating}>(
      `${endpoints.groups}/${groupId}/rate/`, 
      { rating, comment }, 
      {
        headers: this.getHeaders()
      }
    );
  }

  // Get ratings for a group
  getGroupRatings(groupId: number): Observable<GroupRatingsResponse> {
    return this.http.get<GroupRatingsResponse>(`${endpoints.groups}/${groupId}/ratings/`, {
      headers: this.getHeaders()
    });
  }
}