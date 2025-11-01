// auth/login-guard.ts
import { inject } from '@angular/core';
import { CanActivate, CanActivateFn, Router } from '@angular/router';
import { Auth } from '../auth';

export const loginGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return true; // allow access to login
  }

  router.navigate(['/home']); // redirect logged-in user to home
  return false;
};
