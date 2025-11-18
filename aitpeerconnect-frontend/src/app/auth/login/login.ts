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
  fieldErrors: { [key: string]: string } = {};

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
    this.fieldErrors = {};
    this.signup = !this.signup;
  }

  validatePassword(password: string): string | null {
    if (password.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (!/[A-Z]/.test(password)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(password)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/[0-9]/.test(password)) {
      return 'Password must contain at least one number';
    }
    return null;
  }

  validateSignupFields(): boolean {
    this.fieldErrors = {};
    let isValid = true;

    if (!this.email.trim()) {
      this.fieldErrors['email'] = 'Email is required';
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) {
      this.fieldErrors['email'] = 'Please enter a valid email address';
      isValid = false;
    }

    if (!this.password.trim()) {
      this.fieldErrors['password'] = 'Password is required';
      isValid = false;
    } else {
      const passwordError = this.validatePassword(this.password);
      if (passwordError) {
        this.fieldErrors['password'] = passwordError;
        isValid = false;
      }
    }

    if (!this.firstName.trim()) {
      this.fieldErrors['firstName'] = 'First name is required';
      isValid = false;
    }

    if (!this.lastName.trim()) {
      this.fieldErrors['lastName'] = 'Last name is required';
      isValid = false;
    }

    if (!this.program_department.trim()) {
      this.fieldErrors['program_department'] = 'Program/Department is required';
      isValid = false;
    }

    return isValid;
  }

  validateLoginFields(): boolean {
    this.fieldErrors = {};
    let isValid = true;

    if (!this.email.trim()) {
      this.fieldErrors['email'] = 'Email is required';
      isValid = false;
    }

    if (!this.password.trim()) {
      this.fieldErrors['password'] = 'Password is required';
      isValid = false;
    }

    return isValid;
  }

  submit() {
    this.error = '';
    this.fieldErrors = {};

    if (this.signup) {
      if (!this.validateSignupFields()) {
        return;
      }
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
    if (!this.validateLoginFields()) {
      return;
    }

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => (this.error = err?.error?.detail || err?.error || 'Login failed'),
    });
  }
}
