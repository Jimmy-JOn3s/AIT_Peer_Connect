import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from './navbar/navbar';
import { AdminNavbarComponent } from './admin-navbar/admin-navbar';
import { AdminModeService } from './services/admin-mode.service';
import { Auth } from './auth/auth';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, NavbarComponent, AdminNavbarComponent],
  template: `
    <!-- Show ONLY Admin Navbar when in admin mode -->
    <app-admin-navbar *ngIf="isAdminMode"></app-admin-navbar>
    
    <!-- Show ONLY User Navbar when NOT in admin mode -->
    <app-navbar *ngIf="!isAdminMode"></app-navbar>
    
    <router-outlet></router-outlet>
  `,
  styleUrls: ['./app.css'],
})
export class App implements OnInit {
  title = 'AITPeerConnect';
  
  private adminModeService = inject(AdminModeService);
  private authService = inject(Auth);
  private router = inject(Router);

  isAdminMode = false;

  ngOnInit(): void {
    // Subscribe to admin mode changes
    this.adminModeService.adminMode$.subscribe(mode => {
      this.isAdminMode = mode;
    });

    // Listen to route changes to auto-switch mode when accessing admin routes
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const url = event.urlAfterRedirects || event.url;
        
        // Auto-switch to admin mode if accessing admin route and user is admin
        if (url.startsWith('/admin') && this.authService.isAdmin() && !this.isAdminMode) {
          this.adminModeService.switchToAdminMode();
        }
      });

    // Initial check
    this.isAdminMode = this.adminModeService.isAdminMode();
  }
}

