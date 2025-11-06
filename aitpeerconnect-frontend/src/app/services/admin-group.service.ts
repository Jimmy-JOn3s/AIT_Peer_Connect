import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { endpoints, route } from '../../environments/api-endpoints';

export interface AdminGroup {
  id: number;
  name: string;
  description: string;
  subject: string;
  max_members: number;
  is_active: boolean;
  created_by: number;
  created_at?: string;
  updated_at?: string;
  member_count?: number;
}

export interface GroupMember {
  id: number;
  user: number;
  group: number;
  role: string;
  joined_at?: string;
}

export interface GroupStats {
  total_groups: number;
  active_groups: number;
  total_members: number;
  average_group_size: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdminGroupService {
  private groupsUrl = endpoints.groups;

  constructor(private http: HttpClient) {}

  /**
   * Get all groups
   */
  getAllGroups(params?: { subject?: string; is_active?: boolean }): Observable<AdminGroup[]> {
    let httpParams = new HttpParams();
    if (params?.subject) {
      httpParams = httpParams.set('subject', params.subject);
    }
    if (params?.is_active !== undefined) {
      httpParams = httpParams.set('is_active', params.is_active.toString());
    }
    return this.http.get<AdminGroup[]>(this.groupsUrl + '/', { params: httpParams });
  }

  /**
   * Get group by ID
   */
  getGroupById(groupId: number): Observable<AdminGroup> {
    return this.http.get<AdminGroup>(route(this.groupsUrl, groupId));
  }

  /**
   * Create a new group
   */
  createGroup(groupData: Partial<AdminGroup>): Observable<AdminGroup> {
    return this.http.post<AdminGroup>(this.groupsUrl + '/', groupData);
  }

  /**
   * Update group
   */
  updateGroup(groupId: number, groupData: Partial<AdminGroup>): Observable<AdminGroup> {
    return this.http.put<AdminGroup>(route(this.groupsUrl, groupId), groupData);
  }

  /**
   * Partially update group
   */
  patchGroup(groupId: number, groupData: Partial<AdminGroup>): Observable<AdminGroup> {
    return this.http.patch<AdminGroup>(route(this.groupsUrl, groupId), groupData);
  }

  /**
   * Delete group
   */
  deleteGroup(groupId: number): Observable<void> {
    return this.http.delete<void>(route(this.groupsUrl, groupId));
  }

  /**
   * Get group members
   */
  getGroupMembers(groupId: number): Observable<GroupMember[]> {
    return this.http.get<GroupMember[]>(route(this.groupsUrl, groupId, 'members'));
  }

  /**
   * Remove member from group
   */
  removeMember(groupId: number, memberId: number): Observable<void> {
    return this.http.delete<void>(route(this.groupsUrl, groupId, 'members', memberId));
  }

  /**
   * Promote member to moderator
   */
  promoteMember(groupId: number, memberId: number): Observable<GroupMember> {
    return this.http.post<GroupMember>(route(this.groupsUrl, groupId, 'members', memberId, 'promote'), {});
  }

  /**
   * Demote member from moderator
   */
  demoteMember(groupId: number, memberId: number): Observable<GroupMember> {
    return this.http.post<GroupMember>(route(this.groupsUrl, groupId, 'members', memberId, 'demote'), {});
  }

  /**
   * Toggle group active status
   */
  toggleActiveStatus(groupId: number, isActive: boolean): Observable<AdminGroup> {
    return this.http.patch<AdminGroup>(route(this.groupsUrl, groupId), { is_active: isActive });
  }

  /**
   * Get group ratings
   */
  getGroupRatings(groupId: number): Observable<any[]> {
    return this.http.get<any[]>(route(this.groupsUrl, groupId, 'ratings'));
  }
}
