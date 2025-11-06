import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../auth/auth';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(Auth);
  const router = inject(Router);

  console.log('AdminGuard - Checking access to:', state.url);
  console.log('AdminGuard - Is logged in:', authService.isLoggedIn());
  console.log('AdminGuard - Is admin:', authService.isAdmin());
  console.log('AdminGuard - User role:', authService.getCurrentUserRole());

  if (!authService.isLoggedIn()) {
    // Not logged in, redirect to login
    console.log('AdminGuard - Redirecting to login: Not logged in');
    router.navigate(['/login']);
    return false;
  }

  if (!authService.isAdmin()) {
    // Not admin, redirect to home
    console.log('AdminGuard - Redirecting to home: Not admin');
    router.navigate(['/home']);
    return false;
  }

  console.log('AdminGuard - Access granted');
  return true;
};