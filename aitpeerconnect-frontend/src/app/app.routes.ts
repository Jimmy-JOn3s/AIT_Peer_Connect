import { Routes } from '@angular/router';
import { authGuard } from './auth/auth-guard';
import { loginGuard } from './auth/login/login-guard';
import { adminGuard } from './auth/admin-guard';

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
    loadComponent: () => import('./dashboard/dashboard').then(m => m.Dashboard),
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
  {
    path: 'discussions',
    loadComponent: () => import('./discussions/discussions').then(m => m.Discussions),
    canActivate: [authGuard] // show discussions only if logged in
  },
  {
    path: 'facilities',
    loadComponent: () => import('./facilities/facilities').then(m => m.Facilities),
    canActivate: [authGuard] // show facilities only if logged in
  },
  {
    path: 'my-bookings',
    loadComponent: () => import('./user-bookings/user-bookings').then(m => m.UserBookings),
    canActivate: [authGuard] // show bookings only if logged in
  },
  
  // Admin Routes
  {
    path: 'admin/dashboard',
    loadComponent: () => import('./admin-dashboard/admin-dashboard').then(m => m.AdminDashboardComponent),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/users',
    loadComponent: () => import('./admin-users/admin-users').then(m => m.AdminUsersComponent),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/facilities',
    loadComponent: () => import('./admin-facilities/admin-facilities').then(m => m.AdminFacilitiesComponent),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/groups',
    loadComponent: () => import('./admin-groups/admin-groups').then(m => m.AdminGroupsComponent),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/discussions',
    loadComponent: () => import('./admin-discussions/admin-discussions').then(m => m.AdminDiscussionsComponent),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/feedback',
    loadComponent: () => import('./admin-feedback/admin-feedback').then(m => m.AdminFeedbackComponent),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/bookings',
    loadComponent: () => import('./admin-bookings/admin-bookings').then(m => m.AdminBookingsComponent),
    canActivate: [adminGuard] // show admin bookings only if admin
  },
  {
    path: 'admin/audit-logs',
    loadComponent: () => import('./audit-logs/audit-logs.component').then(m => m.AuditLogsComponent),
    canActivate: [adminGuard] // show audit logs only if admin
  },

  { path: '**', redirectTo: 'landing' } // fallback
];