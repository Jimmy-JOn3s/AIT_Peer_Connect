import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../auth/auth';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(Auth);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    // Not logged in, redirect to login
    router.navigate(['/login']);
    return false;
  }

  if (!authService.isAdmin()) {
    // Not admin, redirect to home
    router.navigate(['/home']);
    return false;
  }

  return true;
};