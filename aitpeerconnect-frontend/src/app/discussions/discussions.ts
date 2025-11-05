import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DiscussionService, Discussion, Comment } from '../services/discussion.service';
import { StudyGroupService, StudyGroup, GroupMember } from '../services/study-group.service';
import { Auth } from '../auth/auth';
import { NavbarComponent } from '../navbar/navbar';

@Component({
  selector: 'app-discussions',
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './discussions.html',
  styleUrl: './discussions.css',
})
export class Discussions implements OnInit {
  discussions: Discussion[] = [];
  selectedDiscussion: Discussion | null = null;
  comments: Comment[] = [];
  groups: StudyGroup[] = [];
  groupsWhereCanCreate: StudyGroup[] = []; // Groups where user is admin or mentor
  selectedGroup: StudyGroup | null = null;
  filterGroupId: number = 0; // For the filter dropdown
  
  isLoading = false;
  error = '';
  successMessage = '';
  
  // Form data
  showCreateForm = false;
  formData: Discussion = {
    group: 0,
    title: '',
    body: '',
    status: 'published'
  };
  
  // Comment form
  newCommentBody = '';
  
  // Rating
  showRatingModal = false;
  ratingValue = 5;
  
  // View mode
  viewMode: 'list' | 'detail' = 'list';

  constructor(
    private discussionService: DiscussionService,
    private studyGroupService: StudyGroupService,
    private auth: Auth,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Check query params first to get group_id
    this.route.queryParams.subscribe(params => {
      const groupId = params['group_id'];
      const discussionId = params['discussion_id'];
      const shouldCreate = params['create'];
      
      // Load groups first, then handle navigation
      this.loadGroups(() => {
        if (groupId) {
          this.loadDiscussionsByGroup(parseInt(groupId));
          
          // If create flag is set, open create form
          if (shouldCreate === 'true') {
            setTimeout(() => this.openCreateForm(), 100);
          }
          
          // If discussion_id is set, open that discussion
          if (discussionId) {
            setTimeout(() => {
              const discussion = this.discussions.find(d => d.id === parseInt(discussionId));
              if (discussion) {
                this.viewDiscussion(discussion);
              }
            }, 500);
          }
        } else {
          this.loadDiscussions();
        }
      });
    });
  }

  loadGroups(callback?: () => void): void {
    this.studyGroupService.getStudyGroups().subscribe({
      next: (groups) => {
        this.groups = groups;
        this.filterGroupsWhereCanCreate();
        if (callback) callback();
      },
      error: (err) => {
        console.error('Error loading groups:', err);
        if (callback) callback();
      }
    });
  }

  filterGroupsWhereCanCreate(): void {
    const currentUserId = this.auth.getCurrentUserId();
    if (!currentUserId) {
      this.groupsWhereCanCreate = [];
      return;
    }

    this.groupsWhereCanCreate = this.groups.filter(group => {
      if (!group.members) return false;
      
      const userMembership = group.members.find(
        member => member.user === currentUserId
      );
      
      return userMembership && 
             (userMembership.role_in_group === 'admin' || 
              userMembership.role_in_group === 'mentor');
    });
  }

  loadDiscussions(): void {
    this.isLoading = true;
    this.error = '';
    
    this.discussionService.getDiscussions().subscribe({
      next: (discussions) => {
        this.discussions = discussions;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load discussions. Please try again.';
        this.isLoading = false;
        console.error('Error loading discussions:', err);
      }
    });
  }

  loadDiscussionsByGroup(groupId: number): void {
    this.isLoading = true;
    this.error = '';
    
    // Find and set the selected group
    const group = this.groups.find(g => g.group_id === groupId);
    if (group) {
      this.selectedGroup = group;
      this.filterGroupId = groupId; // Sync the dropdown
    }
    
    this.discussionService.getDiscussions(groupId).subscribe({
      next: (discussions) => {
        this.discussions = discussions;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load discussions. Please try again.';
        this.isLoading = false;
        console.error('Error loading discussions:', err);
      }
    });
  }

  viewDiscussion(discussion: Discussion): void {
    this.selectedDiscussion = discussion;
    this.viewMode = 'detail';
    this.loadComments(discussion.id!);
  }

  backToList(): void {
    this.viewMode = 'list';
    this.selectedDiscussion = null;
    this.comments = [];
    this.newCommentBody = '';
  }

  loadComments(discussionId: number): void {
    this.discussionService.getComments(discussionId).subscribe({
      next: (comments) => {
        this.comments = comments;
      },
      error: (err) => {
        console.error('Error loading comments:', err);
      }
    });
  }

  openCreateForm(): void {
    if (!this.isLoggedIn()) {
      this.error = 'You must be logged in to create discussions.';
      return;
    }
    
    this.showCreateForm = true;
    this.error = '';
    this.successMessage = '';
    
    // Pre-select group if filtering by group
    if (this.selectedGroup) {
      this.formData.group = this.selectedGroup.group_id!;
    } else {
      this.formData.group = 0;
    }
  }

  canCreateDiscussion(): boolean {
    if (!this.isLoggedIn()) return false;
    
    // If a group is selected, check user's role in that group
    if (this.selectedGroup) {
      const currentUserId = this.auth.getCurrentUserId();
      if (!currentUserId || !this.selectedGroup.members) return false;
      
      const membership = this.selectedGroup.members.find(m => m.user === currentUserId);
      if (!membership) return false;
      
      return membership.role_in_group === 'admin' || membership.role_in_group === 'mentor';
    }
    
    // If no specific group is selected, user needs to select a group where they are admin/mentor
    return true;
  }

  closeCreateForm(): void {
    this.showCreateForm = false;
    this.formData = {
      group: 0,
      title: '',
      body: '',
      status: 'published'
    };
  }

  createDiscussion(): void {
    if (!this.formData.title.trim() || !this.formData.body.trim() || !this.formData.group) {
      this.error = 'Please fill in all required fields.';
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.discussionService.createDiscussion(this.formData).subscribe({
      next: (newDiscussion) => {
        this.discussions.unshift(newDiscussion);
        this.successMessage = 'Discussion created successfully!';
        this.closeCreateForm();
        this.isLoading = false;
        setTimeout(() => this.dismissMessage(), 3000);
      },
      error: (err) => {
        if (err.error?.detail || err.error?.error) {
          this.error = err.error.detail || err.error.error;
        } else {
          this.error = 'Failed to create discussion. Make sure you are a member of the group.';
        }
        this.isLoading = false;
        console.error('Error creating discussion:', err);
      }
    });
  }

  postComment(): void {
    if (!this.newCommentBody.trim() || !this.selectedDiscussion) {
      return;
    }

    this.isLoading = true;
    
    this.discussionService.createComment(this.selectedDiscussion.id!, this.newCommentBody).subscribe({
      next: (comment) => {
        this.successMessage = 'Comment posted! It will appear after approval.';
        this.newCommentBody = '';
        this.isLoading = false;
        setTimeout(() => this.dismissMessage(), 3000);
      },
      error: (err) => {
        if (err.error?.detail || err.error?.error) {
          this.error = err.error.detail || err.error.error;
        } else {
          this.error = 'Failed to post comment. Please try again.';
        }
        this.isLoading = false;
        console.error('Error posting comment:', err);
      }
    });
  }

  approveComment(comment: Comment): void {
    if (!this.selectedDiscussion) return;
    
    this.discussionService.approveComment(this.selectedDiscussion.id!, comment.id!).subscribe({
      next: (response) => {
        comment.is_approved = true;
        this.successMessage = 'Comment approved successfully!';
        setTimeout(() => this.dismissMessage(), 2000);
      },
      error: (err) => {
        this.error = 'Failed to approve comment. You may not have permission.';
        console.error('Error approving comment:', err);
      }
    });
  }

  openRatingModal(): void {
    this.showRatingModal = true;
    this.ratingValue = 5;
  }

  closeRatingModal(): void {
    this.showRatingModal = false;
  }

  submitRating(): void {
    if (!this.selectedDiscussion) return;
    
    this.isLoading = true;
    
    this.discussionService.rateDiscussion(this.selectedDiscussion.id!, this.ratingValue).subscribe({
      next: () => {
        this.successMessage = 'Rating submitted successfully!';
        this.closeRatingModal();
        this.isLoading = false;
        // Reload discussion to get updated average rating
        this.discussionService.getDiscussion(this.selectedDiscussion!.id!).subscribe({
          next: (updated) => {
            this.selectedDiscussion = updated;
          }
        });
        setTimeout(() => this.dismissMessage(), 2000);
      },
      error: (err) => {
        this.error = 'Failed to submit rating. Please try again.';
        this.isLoading = false;
        console.error('Error submitting rating:', err);
      }
    });
  }

  canApproveComments(): boolean {
    // User can approve if they are admin or group creator
    if (!this.auth.isLoggedIn() || !this.selectedDiscussion) return false;
    
    // Check if user is admin role
    if (this.auth.isAdmin()) return true;
    
    // Find the group and check if user is creator
    const groupId = this.selectedDiscussion.group;
    const group = this.groups.find(g => g.group_id === groupId);
    if (!group) return false;
    
    const currentUserId = this.auth.getCurrentUserId();
    return group.created_by === currentUserId;
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  dismissMessage(): void {
    this.successMessage = '';
    this.error = '';
  }

  onFilterChange(): void {
    if (this.filterGroupId === 0) {
      // Show all discussions
      this.clearFilter();
    } else {
      // Filter by selected group
      this.loadDiscussionsByGroup(this.filterGroupId);
    }
  }

  clearFilter(): void {
    this.filterGroupId = 0;
    this.selectedGroup = null;
    this.loadDiscussions();
    // Clear query params
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      queryParamsHandling: 'merge'
    });
  }

  getGroupName(groupId: number): string {
    const group = this.groups.find(g => g.group_id === groupId);
    return group ? group.name : 'Unknown Group';
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
