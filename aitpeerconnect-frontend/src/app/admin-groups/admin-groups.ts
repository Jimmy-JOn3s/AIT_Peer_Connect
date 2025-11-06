import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminGroupService, AdminGroup } from '../services/admin-group.service';

@Component({
  selector: 'app-admin-groups',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-groups.html',
  styleUrls: ['./admin-groups.css']
})
export class AdminGroupsComponent implements OnInit {
  private groupService = inject(AdminGroupService);
  groups: AdminGroup[] = [];
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.loadGroups();
  }

  loadGroups(): void {
    this.loading = true;
    this.groupService.getAllGroups().subscribe({
      next: (data) => { this.groups = data; this.loading = false; },
      error: (err) => { this.error = 'Failed to load groups'; this.loading = false; }
    });
  }

  toggleActive(group: AdminGroup): void {
    this.groupService.toggleActiveStatus(group.id, !group.is_active).subscribe({
      next: () => this.loadGroups(),
      error: () => alert('Failed to toggle group status')
    });
  }

  deleteGroup(id: number): void {
    if (confirm('Delete this group?')) {
      this.groupService.deleteGroup(id).subscribe({
        next: () => this.loadGroups(),
        error: () => alert('Failed to delete group')
      });
    }
  }
}
