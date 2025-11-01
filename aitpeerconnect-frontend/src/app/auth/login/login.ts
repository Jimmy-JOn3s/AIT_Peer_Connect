import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Auth } from '../auth';
import { UserService } from '../../services/user';
import { NavbarComponent } from '../../navbar/navbar'; // ✅ add this import

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login {
  // Login fields
  email = '';
  password = '';

  // Signup fields
  signup = false;
  username = '';
  firstName = '';
  lastName = '';
  program_department = '';
  academic_interests = '';

  error = '';

  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private userService = inject(UserService);
  
  ngOnInit() {
    // Check URL to decide mode
    this.route.url.subscribe(urlSegments => {
      const currentPath = urlSegments[0]?.path;
      this.signup = currentPath === 'signup';
    });
  }

  toggleSignup() {
    this.error = '';
    this.signup = !this.signup;
  }

  submit() {
    this.error = '';

    if (this.signup) {
      const payload = {
        username: this.username || this.email,
        email: this.email,
        first_name: this.firstName,
        last_name: this.lastName,
        password: this.password,
        program_department: this.program_department,
        academic_interests: this.academic_interests,
      };

      this.userService.create(payload).subscribe({
        next: () => {
          // Auto-login after signup
          this.auth.login(this.email, this.password).subscribe({
            next: () => {
              const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
              this.router.navigateByUrl(returnUrl);
            },
            error: (err) => (this.error = err?.error?.detail || 'Signup succeeded but login failed'),
          });
        },
        error: (err) => {
          this.error = err?.error || err?.message || 'Signup failed';
        },
      });

      return;
    }

    // Login flow
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => (this.error = err?.error?.detail || err?.error || 'Login failed'),
    });
  }
}
