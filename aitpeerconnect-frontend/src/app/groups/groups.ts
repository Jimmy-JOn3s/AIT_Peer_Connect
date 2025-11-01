import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StudyGroupService, StudyGroup, GroupMember } from '../services/study-group.service';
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

  constructor(
    private studyGroupService: StudyGroupService,
    private auth: Auth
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
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.filteredGroups = this.studyGroups.filter(group =>
      group.name.toLowerCase().includes(term) ||
      group.subject_tags.toLowerCase().includes(term) ||
      group.created_by_username?.toLowerCase().includes(term)
    );
  }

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
}
