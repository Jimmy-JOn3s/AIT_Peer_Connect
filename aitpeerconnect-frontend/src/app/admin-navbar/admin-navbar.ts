import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../auth/auth';
import { AdminModeService } from '../services/admin-mode.service';

@Component({
  selector: 'app-admin-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin-navbar.html',
  styleUrls: ['./admin-navbar.css']
})
export class AdminNavbarComponent {
  private authService = inject(Auth);
  private router = inject(Router);
  private adminModeService = inject(AdminModeService);

  get username(): string | null {
    return this.authService.getCurrentUsername();
  }

  switchToUserMode(): void {
    this.adminModeService.switchToUserMode();
    this.router.navigate(['/home']);
  }

  logout(): void {
    this.authService.logout();
    this.adminModeService.clearMode();
    this.router.navigate(['/login']);
  }
}
