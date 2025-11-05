import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StudyGroupService, StudyGroup, GroupMember } from '../services/study-group.service';
import { DiscussionService, Discussion } from '../services/discussion.service';
import { Auth } from '../auth/auth';
import { forkJoin } from 'rxjs';
import { NavbarComponent } from '../navbar/navbar';

@Component({
  selector: 'app-groups',
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './groups.html',
  styleUrl: './groups.css',
})
export class Groups implements OnInit {
  studyGroups: StudyGroup[] = [];
  filteredGroups: StudyGroup[] = [];
  // Pagination
  Math=Math;
  pageSize = 6;
  currentPage = 1;
  isLoading = false;
  error = '';
  successMessage = '';
  searchTerm = '';

  // Form data
  showForm = false;
  editingGroup: StudyGroup | null = null;
  formData: StudyGroup = {
    name: '',
    subject_tags: ''
  };

  // View details modal
  showDetailsModal = false;
  selectedGroup: StudyGroup | null = null;

  // Rating modal
  showRatingModal = false;
  ratingValue = 5;
  ratingComment = '';

  // Discussions view
  showDiscussionsView = false;
  groupDiscussions: Discussion[] = [];

  constructor(
    private studyGroupService: StudyGroupService,
    private discussionService: DiscussionService,
    private auth: Auth,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadStudyGroups();
  }

  loadStudyGroups(): void {
    this.isLoading = true;
    this.error = '';
    
    this.studyGroupService.getStudyGroups().subscribe({
      next: (groups) => {
  this.studyGroups = groups;
  this.currentPage = 1;
  this.loadMembersForAllGroups();
      },
      error: (err) => {
        this.error = 'Failed to load study groups. Please try again.';
        this.isLoading = false;
        console.error('Error loading groups:', err);
      }
    });
  }

  loadMembersForAllGroups(): void {
    if (this.studyGroups.length === 0) {
        this.filteredGroups = this.studyGroups;
        this.currentPage = 1;
      this.isLoading = false;
      return;
    }

    // Create array of member requests for all groups
    const memberRequests = this.studyGroups.map(group => 
      this.studyGroupService.getGroupMembers(group.group_id!)
    );

    forkJoin(memberRequests).subscribe({
      next: (memberResponses) => {
        // Attach members to each group
        memberResponses.forEach((response, index) => {
          this.studyGroups[index].members = response.members;
        });
        
        this.filteredGroups = this.studyGroups;
        this.currentPage = 1;
        this.isLoading = false;
      },
      error: (err) => {
        // If members fail to load, still show groups but without member info
        console.warn('Failed to load group members:', err);
        this.filteredGroups = this.studyGroups;
        this.isLoading = false;
      }
    });
  }

  filterGroups(): void {
    if (!this.searchTerm.trim()) {
      this.filteredGroups = this.studyGroups;
      this.currentPage = 1;
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredGroups = this.studyGroups.filter(group =>
      group.name.toLowerCase().includes(term) ||
      group.subject_tags.toLowerCase().includes(term) ||
      group.created_by_username?.toLowerCase().includes(term)
    );
    this.currentPage = 1;
  }

  // Pagination helpers
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredGroups.length / this.pageSize));
  }

  get pagedGroups(): StudyGroup[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredGroups.slice(start, start + this.pageSize);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  prevPage(): void { this.goToPage(this.currentPage - 1); }
  nextPage(): void { this.goToPage(this.currentPage + 1); }

  showCreateForm(): void {
    this.editingGroup = null;
    this.formData = { name: '', subject_tags: '' };
    this.showForm = true;
    this.error = '';
    this.successMessage = '';
  }

  showEditForm(group: StudyGroup): void {
    this.editingGroup = group;
    this.formData = { 
      name: group.name, 
      subject_tags: group.subject_tags 
    };
    this.showForm = true;
    this.error = '';
    this.successMessage = '';
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingGroup = null;
    this.formData = { name: '', subject_tags: '' };
    this.error = '';
    this.successMessage = '';
  }

  saveGroup(): void {
    if (!this.formData.name.trim() || !this.formData.subject_tags.trim()) {
      this.error = 'Please fill in all required fields.';
      return;
    }

    this.isLoading = true;
    this.error = '';

    if (this.editingGroup) {
      // Update existing group
      this.studyGroupService.updateStudyGroup(this.editingGroup.group_id!, this.formData).subscribe({
        next: (updatedGroup) => {
          const index = this.studyGroups.findIndex(g => g.group_id === updatedGroup.group_id);
          if (index !== -1) {
            this.studyGroups[index] = updatedGroup;
            this.filterGroups();
          }
          this.successMessage = 'Study group updated successfully!';
          this.cancelForm();
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 403) {
            this.error = 'You can only edit groups that you created.';
          } else {
            this.error = 'Failed to update study group. Please try again.';
          }
          this.isLoading = false;
          console.error('Error updating group:', err);
        }
      });
    } else {
      // Create new group
      this.studyGroupService.createStudyGroup(this.formData).subscribe({
        next: (newGroup) => {
          this.studyGroups.push(newGroup);
          // Reload all groups to get updated member info (since creator auto-joins)
          this.loadStudyGroups();
          this.successMessage = 'Study group created successfully!';
          this.cancelForm();
        },
        error: (err) => {
          if (err.status === 403) {
            this.error = 'You can only delete groups that you created.';
          } else {
            this.error = 'Failed to delete study group. Please try again.';
          }
          this.isLoading = false;
          console.error('Error deleting group:', err);
        }
      });
    }
  }

  deleteGroup(group: StudyGroup): void {
    if (!confirm(`Are you sure you want to delete "${group.name}"? This action cannot be undone.`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.studyGroupService.deleteStudyGroup(group.group_id!).subscribe({
      next: () => {
        this.studyGroups = this.studyGroups.filter(g => g.group_id !== group.group_id);
        this.filterGroups();
        this.successMessage = 'Study group deleted successfully!';
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to delete study group. Please try again.';
        this.isLoading = false;
        console.error('Error deleting group:', err);
      }
    });
  }

  dismissMessage(): void {
    this.error = '';
    this.successMessage = '';
  }

  getSubjectTagsArray(tags: string): string[] {
    return tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
  }

  canEditGroup(group: StudyGroup): boolean {
    const currentUserId = this.auth.getCurrentUserId();
    return currentUserId !== null && group.created_by === currentUserId;
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  isUserInGroup(group: StudyGroup): boolean {
    const currentUserId = this.auth.getCurrentUserId();
    if (!currentUserId || !group.members) {
      return false;
    }
    return group.members.some(member => member.user === currentUserId);
  }

  getUserRoleInGroup(group: StudyGroup): string | null {
    const currentUserId = this.auth.getCurrentUserId();
    if (!currentUserId || !group.members) {
      return null;
    }
    const membership = group.members.find(member => member.user === currentUserId);
    return membership ? membership.role_in_group : null;
  }

  showGroupDetails(group: StudyGroup): void {
    this.selectedGroup = group;
    this.showDetailsModal = true;
    this.error = '';
    this.successMessage = '';
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedGroup = null;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getMembersByRole(group: StudyGroup, role: string): GroupMember[] {
    if (!group.members) return [];
    return group.members.filter(member => member.role_in_group === role);
  }

  joinGroup(group: StudyGroup): void {
    if (!this.isLoggedIn()) {
      this.error = 'You must be logged in to join a group.';
      return;
    }

    if (this.isUserInGroup(group)) {
      this.error = 'You are already a member of this group.';
      return;
    }

    this.isLoading = true;
    this.error = '';
    
    this.studyGroupService.joinGroup(group.group_id!).subscribe({
      next: (response) => {
        // Add the new membership to the group's members array
        if (!group.members) {
          group.members = [];
        }
        group.members.push(response.membership);
        
        // Update member count
        group.member_count = group.members.length;
        
        this.successMessage = response.message;
        this.isLoading = false;
        
        // Refresh groups to ensure consistency
        this.loadStudyGroups();
      },
      error: (err) => {
        if (err.status === 400) {
          this.error = err.error?.error || 'You are already a member of this group.';
        } else if (err.status === 401 || err.status === 403) {
          this.error = 'You must be logged in to join a group.';
        } else {
          this.error = 'Failed to join group. Please try again.';
        }
        this.isLoading = false;
        console.error('Error joining group:', err);
      }
    });
  }

  leaveGroup(group: StudyGroup): void {
    if (!this.isLoggedIn()) {
      this.error = 'You must be logged in to leave a group.';
      return;
    }

    if (!this.isUserInGroup(group)) {
      this.error = 'You are not a member of this group.';
      return;
    }

    if (!confirm(`Are you sure you want to leave "${group.name}"?`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';
    
    this.studyGroupService.leaveGroup(group.group_id!).subscribe({
      next: (response) => {
        // Remove current user from the group's members array
        const currentUserId = this.auth.getCurrentUserId();
        if (group.members && currentUserId) {
          group.members = group.members.filter(member => member.user !== currentUserId);
          group.member_count = group.members.length;
        }
        
        this.successMessage = response.message;
        this.isLoading = false;
        
        // Refresh groups to ensure consistency
        this.loadStudyGroups();
      },
      error: (err) => {
        if (err.status === 400) {
          this.error = err.error?.error || 'You are not a member of this group.';
        } else if (err.status === 401 || err.status === 403) {
          this.error = 'You must be logged in to leave a group.';
        } else {
          this.error = 'Failed to leave group. Please try again.';
        }
        this.isLoading = false;
        console.error('Error leaving group:', err);
      }
    });
  }

  canJoinGroup(group: StudyGroup): boolean {
    return this.isLoggedIn() && !this.isUserInGroup(group);
  }

  canLeaveGroup(group: StudyGroup): boolean {
    if (!this.isLoggedIn() || !this.isUserInGroup(group)) {
      return false;
    }
    
    // Prevent admin/creator from leaving the group
    const currentUserId = this.auth.getCurrentUserId();
    if (currentUserId && group.created_by === currentUserId) {
      return false; // Creator cannot leave
    }
    
    const userRole = this.getUserRoleInGroup(group);
    if (userRole === 'admin') {
      return false; // Admin cannot leave
    }
    
    return true;
  }

  isCurrentUserAdmin(): boolean {
    return this.auth.isAdmin();
  }

  canManageGroupMembers(group: StudyGroup): boolean {
    // Only allow admin users or group creators to manage members
    return this.isCurrentUserAdmin() || this.canEditGroup(group);
  }

  promoteMemberToMentor(group: StudyGroup, member: GroupMember): void {
    if (!this.canManageGroupMembers(group)) {
      this.error = 'You do not have permission to manage group members.';
      return;
    }

    if (member.role_in_group !== 'member') {
      this.error = 'Only regular members can be promoted to mentor.';
      return;
    }

    if (!confirm(`Are you sure you want to promote ${member.username} to mentor?`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';
    
    this.studyGroupService.updateMemberRole(group.group_id!, member.id, 'mentor').subscribe({
      next: (response) => {
        // Update the member's role in the local data
        const memberIndex = group.members?.findIndex(m => m.id === member.id);
        if (memberIndex !== undefined && memberIndex !== -1 && group.members) {
          group.members[memberIndex].role_in_group = 'mentor';
        }
        
        this.successMessage = `Successfully promoted ${member.username} to mentor.`;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error promoting member:', err);
        this.error = 'Failed to promote member. ' + (err.error?.error || err.message || 'Please try again.');
        this.isLoading = false;
      }
    });
  }

  demoteMentorToMember(group: StudyGroup, member: GroupMember): void {
    if (!this.canManageGroupMembers(group)) {
      this.error = 'You do not have permission to manage group members.';
      return;
    }

    if (member.role_in_group !== 'mentor') {
      this.error = 'Only mentors can be demoted to regular member.';
      return;
    }

    if (!confirm(`Are you sure you want to demote ${member.username} from mentor to regular member?`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';
    
    this.studyGroupService.updateMemberRole(group.group_id!, member.id, 'member').subscribe({
      next: (response) => {
        // Update the member's role in the local data
        const memberIndex = group.members?.findIndex(m => m.id === member.id);
        if (memberIndex !== undefined && memberIndex !== -1 && group.members) {
          group.members[memberIndex].role_in_group = 'member';
        }
        
        this.successMessage = `Successfully demoted ${member.username} to regular member.`;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error demoting member:', err);
        this.error = 'Failed to demote member. ' + (err.error?.error || err.message || 'Please try again.');
        this.isLoading = false;
      }
    });
  }

  openRatingModal(group: StudyGroup): void {
    if (!this.isLoggedIn()) {
      this.error = 'You must be logged in to rate a group.';
      return;
    }

    if (!this.isUserInGroup(group)) {
      this.error = 'You must be a member of the group to rate it.';
      return;
    }

    this.selectedGroup = group;
    this.showRatingModal = true;
    this.ratingValue = 5;
    this.ratingComment = '';
  }

  closeRatingModal(): void {
    this.showRatingModal = false;
    this.ratingValue = 5;
    this.ratingComment = '';
  }

  submitRating(): void {
    if (!this.selectedGroup) return;

    this.isLoading = true;
    this.error = '';

    this.studyGroupService.rateGroup(this.selectedGroup.group_id!, this.ratingValue, this.ratingComment).subscribe({
      next: (response) => {
        this.successMessage = 'Rating submitted successfully!';
        this.isLoading = false;
        
        // Fetch updated rating for this group
        this.studyGroupService.getGroupRatings(this.selectedGroup!.group_id!).subscribe({
          next: (ratingsData) => {
            // Update the average rating in the groups array
            const groupIndex = this.studyGroups.findIndex(g => g.group_id === this.selectedGroup!.group_id);
            if (groupIndex !== -1) {
              this.studyGroups[groupIndex].average_rating = ratingsData.average_rating;
            }
            
            // Update selected group as well
            if (this.selectedGroup) {
              this.selectedGroup.average_rating = ratingsData.average_rating;
            }
          },
          error: (err) => {
            console.error('Error fetching updated ratings:', err);
          }
        });
        
        this.closeRatingModal();
        setTimeout(() => this.dismissMessage(), 3000);
      },
      error: (err) => {
        if (err.error?.error) {
          this.error = err.error.error;
        } else {
          this.error = 'Failed to submit rating. Please try again.';
        }
        this.isLoading = false;
        console.error('Error submitting rating:', err);
      }
    });
  }

  canRateGroup(group: StudyGroup): boolean {
    return this.isLoggedIn() && this.isUserInGroup(group);
  }

  viewGroupDiscussions(group: StudyGroup): void {
    if (!this.isUserInGroup(group)) {
      this.error = 'You must be a member of this group to view discussions.';
      return;
    }

    this.selectedGroup = group;
    this.showDiscussionsView = true;
    this.showDetailsModal = false;
    this.loadGroupDiscussions(group.group_id!);
  }

  loadGroupDiscussions(groupId: number): void {
    this.isLoading = true;
    this.discussionService.getDiscussions(groupId).subscribe({
      next: (discussions) => {
        this.groupDiscussions = discussions;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load discussions.';
        this.isLoading = false;
        console.error('Error loading discussions:', err);
      }
    });
  }

  closeDiscussionsView(): void {
    this.showDiscussionsView = false;
    this.groupDiscussions = [];
    this.selectedGroup = null;
  }

  viewDiscussionDetail(discussionId: number): void {
    // Navigate to discussions page with the specific discussion
    this.router.navigate(['/discussions'], { 
      queryParams: { 
        group_id: this.selectedGroup?.group_id,
        discussion_id: discussionId 
      } 
    });
  }

  canCreateDiscussion(group: StudyGroup): boolean {
    if (!this.isLoggedIn() || !this.isUserInGroup(group)) {
      return false;
    }
    const role = this.getUserRoleInGroup(group);
    return role === 'admin' || role === 'mentor';
  }

  createDiscussionForGroup(): void {
    if (!this.selectedGroup) return;
    // Navigate to discussions page with group pre-selected
    this.router.navigate(['/discussions'], { 
      queryParams: { 
        group_id: this.selectedGroup.group_id,
        create: 'true'
      } 
    });
  }
}
