import { Component } from '@angular/core';
import { Auth } from './auth/auth'; // adjust the path if needed
import { Router } from '@angular/router';
import { NavbarComponent } from './navbar/navbar';

@Component({
  selector: 'app-home',
  standalone: true,
  template: `
    <app-navbar></app-navbar>
    <div>
      <button (click)="logout()">Logout</button>
    </div>
  `,
  imports: [NavbarComponent]
})
export class Home {
  constructor(private auth: Auth, private router: Router) {}

  logout() {
    this.auth.logout();
    // Optionally, navigate to login page after logout
    this.router.navigate(['/login']);
  }
}
