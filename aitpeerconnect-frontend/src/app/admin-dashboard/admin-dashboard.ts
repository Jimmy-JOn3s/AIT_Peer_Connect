import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AdminDashboardService, SystemOverview } from '../services/admin-dashboard.service';
import { AdminModeService } from '../services/admin-mode.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboardComponent implements OnInit {
  private dashboardService = inject(AdminDashboardService);
  private adminModeService = inject(AdminModeService);
  private router = inject(Router);

  systemOverview: SystemOverview | null = null;
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading = true;
    this.error = null;

    this.dashboardService.getSystemOverview().subscribe({
      next: (data) => {
        this.systemOverview = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading dashboard data:', err);
        this.error = 'Failed to load dashboard data';
        this.loading = false;
      }
    });
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  switchToUserMode(): void {
    this.adminModeService.switchToUserMode();
    this.router.navigate(['/home']);
  }
}
