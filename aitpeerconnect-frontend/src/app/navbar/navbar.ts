import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../auth/auth';
import { AdminModeService } from '../services/admin-mode.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule], // important: RouterModule for routerLink
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.css']
})
export class NavbarComponent {
  private authService = inject(Auth);
  private router = inject(Router);
  private adminModeService = inject(AdminModeService);

  isMenuOpen = false;

  get isAuthenticated(): boolean {
    return this.authService.isLoggedIn();
  }

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  switchToAdminMode(): void {
    if (this.adminModeService.switchToAdminMode()) {
      this.router.navigate(['/admin/dashboard']);
    }
  }

  logout(): void {
    this.authService.logout();
    this.adminModeService.clearMode();
    this.router.navigate(['/login']); // redirect after logout
  }
}
