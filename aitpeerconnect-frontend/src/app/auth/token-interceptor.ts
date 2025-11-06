import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { Router } from '@angular/router';
import { Auth } from './auth';
import { AdminModeService } from '../services/admin-mode.service';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getAccessToken();
  const adminModeService = inject(AdminModeService);

  const modifiedReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(modifiedReq).pipe(
    catchError((err: any) => {
      if (err && (err.status === 401 || err.status === 403)) {
        // token expired or unauthorized; clear auth, clear admin-mode, and navigate to login
        try {
          // Clear auth storage
          auth.logout();

          // Ensure admin mode is cleared so admin navbar does not remain visible
          try {
            adminModeService.clearMode();
          } catch (e) {
            // If adminModeService is not available for some reason, ignore
            console.warn('Could not clear admin mode during logout:', e);
          }

          // Redirect to login. Use replaceUrl to avoid leaving a back entry to the expired page.
          router.navigate(['/login'], { replaceUrl: true });
        } catch (e) {
          // ignore navigation errors during initial bootstrap
        }
      }
      return throwError(() => err);
    })
  );
};
