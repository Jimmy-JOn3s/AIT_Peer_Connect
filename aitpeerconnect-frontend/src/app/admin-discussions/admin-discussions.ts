import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DiscussionService, Discussion, Comment } from '../services/discussion.service';
import { StudyGroupService, StudyGroup } from '../services/study-group.service';
import { Auth } from '../auth/auth';

@Component({
  selector: 'app-admin-discussions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-discussions.html',
  styleUrls: ['./admin-discussions.css']
})
export class AdminDiscussionsComponent implements OnInit {
  discussions: Discussion[] = [];
  selectedDiscussion: Discussion | null = null;
  comments: Comment[] = [];
  groups: StudyGroup[] = [];
  
  isLoading = false;
  error = '';
  successMessage = '';
  
  // Filter
  filterGroupId: number = 0;
  selectedGroup: StudyGroup | null = null;
  
  // View mode
  viewMode: 'list' | 'detail' = 'list';

  constructor(
    private discussionService: DiscussionService,
    private studyGroupService: StudyGroupService,
    private auth: Auth
  ) {}

  ngOnInit(): void {
    this.loadGroups();
    this.loadDiscussions();
  }

  loadGroups(): void {
    this.studyGroupService.getStudyGroups().subscribe({
      next: (groups) => {
        this.groups = groups;
      },
      error: (err) => {
        console.error('Error loading groups:', err);
      }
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
      this.filterGroupId = groupId;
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

  deleteDiscussion(discussion: Discussion, event?: Event): void {
    if (event) {
      event.stopPropagation(); // Prevent card click
    }

    if (!confirm(`Are you sure you want to delete the discussion "${discussion.title}"? This action cannot be undone.`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.discussionService.deleteDiscussion(discussion.id!).subscribe({
      next: () => {
        this.discussions = this.discussions.filter(d => d.id !== discussion.id);
        this.successMessage = 'Discussion deleted successfully!';
        this.isLoading = false;
        
        // If we're in detail view, go back to list
        if (this.viewMode === 'detail' && this.selectedDiscussion?.id === discussion.id) {
          this.backToList();
        }
        
        setTimeout(() => this.dismissMessage(), 3000);
      },
      error: (err) => {
        if (err.status === 403) {
          this.error = 'You do not have permission to delete this discussion.';
        } else {
          this.error = 'Failed to delete discussion. Please try again.';
        }
        this.isLoading = false;
        console.error('Error deleting discussion:', err);
      }
    });
  }

  deleteComment(comment: Comment): void {
    if (!this.selectedDiscussion) return;

    if (!confirm(`Are you sure you want to delete this comment? This action cannot be undone.`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.discussionService.deleteComment(this.selectedDiscussion.id!, comment.id!).subscribe({
      next: () => {
        this.comments = this.comments.filter(c => c.id !== comment.id);
        this.successMessage = 'Comment deleted successfully!';
        this.isLoading = false;
        setTimeout(() => this.dismissMessage(), 3000);
      },
      error: (err) => {
        if (err.status === 403) {
          this.error = 'You do not have permission to delete this comment.';
        } else {
          this.error = 'Failed to delete comment. Please try again.';
        }
        this.isLoading = false;
        console.error('Error deleting comment:', err);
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
        this.error = 'Failed to approve comment.';
        console.error('Error approving comment:', err);
      }
    });
  }

  dismissMessage(): void {
    this.successMessage = '';
    this.error = '';
  }

  onFilterChange(): void {
    if (this.filterGroupId === 0) {
      this.clearFilter();
    } else {
      this.loadDiscussionsByGroup(this.filterGroupId);
    }
  }

  clearFilter(): void {
    this.filterGroupId = 0;
    this.selectedGroup = null;
    this.loadDiscussions();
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

  isAdmin(): boolean {
    return this.auth.isAdmin();
  }
}
