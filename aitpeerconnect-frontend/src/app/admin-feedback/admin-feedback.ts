import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminFeedbackService, Feedback } from '../services/admin-feedback.service';

@Component({
  selector: 'app-admin-feedback',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-feedback.html',
  styleUrls: ['./admin-feedback.css']
})
export class AdminFeedbackComponent implements OnInit {
  private feedbackService = inject(AdminFeedbackService);
  feedback: Feedback[] = [];
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.loadFeedback();
  }

  loadFeedback(): void {
    this.loading = true;
    this.feedbackService.getAllFeedback().subscribe({
      next: (data) => { this.feedback = data; this.loading = false; },
      error: (err) => { this.error = 'Failed to load feedback'; this.loading = false; }
    });
  }

  getStars(rating: number): number[] {
    return Array(Math.floor(rating)).fill(0);
  }

  deleteFeedback(id: number): void {
    if (confirm('Delete this feedback?')) {
      this.feedbackService.deleteFeedback(id).subscribe({
        next: () => this.loadFeedback(),
        error: () => alert('Failed to delete feedback')
      });
    }
  }
}
