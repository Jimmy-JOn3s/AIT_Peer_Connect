import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { DashboardService, UserDashboardStats, QuickStats } from '../services/dashboard.service';
import { Auth } from '../auth/auth';
import { NavbarComponent } from '../navbar/navbar';
@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterModule, NavbarComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  dashboardStats: UserDashboardStats | null = null;
  quickStats: QuickStats | null = null;
  loading = true;
  error: string | null = null;
  currentUser: any = null;

  constructor(
    private dashboardService: DashboardService,
    private authService: Auth,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
    this.loadCurrentUser();
  }

  loadCurrentUser(): void {
    this.currentUser = {
      id: this.authService.getCurrentUserId(),
      username: this.authService.getCurrentUsername(),
      role: this.authService.getCurrentUserRole()
    };
  }

  loadDashboardData(): void {
    this.loading = true;
    this.error = null;

    // Load both quick stats and detailed stats
    Promise.all([
      this.dashboardService.getQuickStats().toPromise(),
      this.dashboardService.getUserDashboardStats().toPromise()
    ]).then(([quickStats, dashboardStats]) => {
      this.quickStats = quickStats!;
      this.dashboardStats = dashboardStats!;
      this.loading = false;
    }).catch(error => {
      console.error('Error loading dashboard data:', error);
      this.error = 'Failed to load dashboard data. Please try again.';
      this.loading = false;
    });
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'confirmed':
        return 'success';
      case 'pending':
        return 'warning';
      case 'cancelled':
        return 'danger';
      case 'completed':
        return 'info';
      default:
        return 'secondary';
    }
  }

  navigateToBookings(): void {
    this.router.navigate(['/bookings']);
  }

  navigateToGroups(): void {
    this.router.navigate(['/groups']);
  }

  navigateToFacilities(): void {
    this.router.navigate(['/facilities']);
  }

  navigateToBookingForm(): void {
    this.router.navigate(['/booking-form']);
  }

  getRoleDisplay(role: string): string {
    switch (role) {
      case 'member':
        return 'Member';
      case 'admin':
        return 'Group Admin';
      case 'mentor':
        return 'Mentor';
      default:
        return role;
    }
  }

  getFacilityTypeDisplay(type: string): string {
    switch (type) {
      case 'room':
        return 'Study Room';
      case 'lab':
        return 'Computer Lab';
      case 'library':
        return 'Library Space';
      case 'conference':
        return 'Conference Room';
      default:
        return type;
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getDaysUntilText(daysUntil: number): string {
    if (daysUntil === 0) {
      return 'Today';
    } else if (daysUntil === 1) {
      return 'Tomorrow';
    } else {
      return `In ${daysUntil} days`;
    }
  }
}
