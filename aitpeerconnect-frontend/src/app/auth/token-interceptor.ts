import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { Router } from '@angular/router';
import { Auth } from './auth';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getAccessToken();

  const modifiedReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(modifiedReq).pipe(
    catchError((err: any) => {
      if (err && err.status === 401) {
        // token expired or unauthorized; clear auth and navigate to login
        auth.logout();
        try {
          router.navigate(['/login']);
        } catch (e) {
          // ignore navigation errors during initial bootstrap
        }
      }
      return throwError(() => err);
    })
  );
};
