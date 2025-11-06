import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminDiscussionService, AdminDiscussion } from '../services/admin-discussion.service';

@Component({
  selector: 'app-admin-discussions',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-discussions">
      <div class="page-header">
        <h1>Discussion Management</h1>
        <button class="btn-primary" (click)="loadDiscussions()">🔄 Refresh</button>
      </div>

      <div class="loading" *ngIf="loading">Loading discussions...</div>
      <div class="error" *ngIf="error">{{ error }}</div>

      <div class="discussions-list" *ngIf="!loading && !error">
        <div class="discussion-item" *ngFor="let discussion of discussions">
          <div class="discussion-header">
            <h3>{{ discussion.title }}</h3>
            <span class="pin-badge" *ngIf="discussion.is_pinned">📌 Pinned</span>
          </div>
          <p>{{ discussion.content }}</p>
          <div class="actions">
            <button class="btn-pin" (click)="togglePin(discussion)">
              {{ discussion.is_pinned ? 'Unpin' : 'Pin' }}
            </button>
            <button class="btn-delete" (click)="deleteDiscussion(discussion.id)">🗑️ Delete</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .admin-discussions { 
      padding: 2rem; 
      max-width: 1200px; 
      margin: 0 auto;
      min-height: 100vh;
      background: #0a192f;
      color: #ccd6f6;
    }
    .page-header { 
      display: flex; 
      justify-content: space-between; 
      margin-bottom: 2rem; 
    }
    .page-header h1 {
      color: #64ffda;
      font-size: 2rem;
    }
    .discussions-list { 
      background: #112240; 
      border-radius: 12px; 
      padding: 1.5rem;
      border: 1px solid #233554;
    }
    .discussion-item { 
      padding: 1.5rem; 
      border-bottom: 1px solid #233554;
      transition: background 0.3s ease;
    }
    .discussion-item:hover {
      background: #1a2f4a;
    }
    .discussion-item:last-child {
      border-bottom: none;
    }
    .discussion-header { 
      display: flex; 
      justify-content: space-between; 
      margin-bottom: 1rem; 
    }
    .discussion-header h3 {
      color: #64ffda;
      margin: 0;
    }
    .discussion-item p {
      color: #ccd6f6;
      margin: 0.5rem 0 1rem 0;
    }
    .pin-badge { 
      background: #ffc107; 
      padding: 0.3rem 0.8rem; 
      border-radius: 12px; 
      font-size: 0.85rem;
      color: #0a192f;
      font-weight: 600;
    }
    .actions {
      display: flex;
      gap: 0.5rem;
    }
    .btn-primary, .btn-pin, .btn-delete { 
      padding: 0.5rem 1rem; 
      border: none; 
      border-radius: 6px; 
      cursor: pointer;
      font-weight: 500;
      transition: all 0.3s ease;
    }
    .btn-primary { 
      background: #64ffda; 
      color: #0a192f; 
    }
    .btn-primary:hover {
      background: #52d3b0;
      transform: translateY(-2px);
    }
    .btn-pin { 
      background: #ffc107; 
      color: #0a192f; 
    }
    .btn-pin:hover {
      background: #e0a800;
    }
    .btn-delete { 
      background: #ff6b6b; 
      color: white; 
    }
    .btn-delete:hover {
      background: #ff5252;
    }
    .loading, .error { 
      text-align: center; 
      padding: 2rem;
      color: #8892b0;
    }
    .error {
      color: #ff6b6b;
    }
  `]
})
export class AdminDiscussionsComponent implements OnInit {
  private discussionService = inject(AdminDiscussionService);
  discussions: AdminDiscussion[] = [];
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.loadDiscussions();
  }

  loadDiscussions(): void {
    this.loading = true;
    this.discussionService.getAllDiscussions().subscribe({
      next: (data) => { this.discussions = data; this.loading = false; },
      error: (err) => { this.error = 'Failed to load discussions'; this.loading = false; }
    });
  }

  togglePin(discussion: AdminDiscussion): void {
    this.discussionService.togglePinStatus(discussion.id, !discussion.is_pinned).subscribe({
      next: () => this.loadDiscussions(),
      error: () => alert('Failed to toggle pin status')
    });
  }

  deleteDiscussion(id: number): void {
    if (confirm('Delete this discussion?')) {
      this.discussionService.deleteDiscussion(id).subscribe({
        next: () => this.loadDiscussions(),
        error: () => alert('Failed to delete discussion')
      });
    }
  }
}
