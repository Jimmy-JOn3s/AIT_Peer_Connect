import { Routes } from '@angular/router';
import { authGuard } from './auth/auth-guard';
import { loginGuard } from './auth/login/login-guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'landing' // redirect to landing by default
  },
  {
    path: 'landing',
    loadComponent: () => import('./landing/landing').then(m => m.LandingPageComponent),
    canActivate: [loginGuard] // if logged in, redirect to home
  },
  {
    path: 'home',
    loadComponent: () => import('./home').then(m => m.Home),
    canActivate: [authGuard] // show home only if logged in
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login').then(m => m.Login),
    canActivate: [loginGuard] // redirect to home if already logged in
  },
  {
    path: 'signup',
    loadComponent: () => import('./auth/login/login').then(m => m.Login),
    canActivate: [loginGuard] // redirect to home if already logged in
  },
  {
    path: 'groups',
    loadComponent: () => import('./groups/groups').then(m => m.Groups),
    canActivate: [authGuard] // show groups only if logged in
  },

  { path: '**', redirectTo: 'landing' } // fallback
];