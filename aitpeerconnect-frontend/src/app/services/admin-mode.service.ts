import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Auth } from '../auth/auth';

@Injectable({
  providedIn: 'root'
})
export class AdminModeService {
  private readonly ADMIN_MODE_KEY = 'admin_mode';
  private adminModeSubject: BehaviorSubject<boolean>;
  public adminMode$: Observable<boolean>;

  constructor(private auth: Auth) {
    // Initialize from localStorage or default to false
    const savedMode = localStorage.getItem(this.ADMIN_MODE_KEY);
    const initialMode = savedMode === 'true' && this.auth.isAdmin();
    this.adminModeSubject = new BehaviorSubject<boolean>(initialMode);
    this.adminMode$ = this.adminModeSubject.asObservable();
  }

  /**
   * Check if currently in admin mode
   */
  isAdminMode(): boolean {
    return this.adminModeSubject.value;
  }

  /**
   * Switch to admin mode (only if user is admin)
   */
  switchToAdminMode(): boolean {
    if (this.auth.isAdmin()) {
      localStorage.setItem(this.ADMIN_MODE_KEY, 'true');
      this.adminModeSubject.next(true);
      return true;
    }
    return false;
  }

  /**
   * Switch to user mode
   */
  switchToUserMode(): void {
    localStorage.setItem(this.ADMIN_MODE_KEY, 'false');
    this.adminModeSubject.next(false);
  }

  /**
   * Toggle between admin and user mode
   */
  toggleMode(): boolean {
    if (this.isAdminMode()) {
      this.switchToUserMode();
      return false;
    } else {
      return this.switchToAdminMode();
    }
  }

  /**
   * Clear admin mode (called on logout)
   */
  clearMode(): void {
    localStorage.removeItem(this.ADMIN_MODE_KEY);
    this.adminModeSubject.next(false);
  }
}
