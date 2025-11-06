import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import {
  AuditLogService,
  AuditLog,
  AuditLogFilter,
  AuditLogStats,
  ACTION_TYPES,
} from '../services/audit-log.service';
import { NavbarComponent } from '../navbar/navbar';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './audit-logs.component.html',
  styleUrls: ['./audit-logs.component.css'],
})
export class AuditLogsComponent implements OnInit, OnDestroy {
  logs: AuditLog[] = [];
  stats: AuditLogStats | null = null;
  loading = false;
  error: string | null = null;

  // Pagination
  currentPage = 1;
  pageSize = 50;
  totalCount = 0;
  hasNext = false;
  hasPrevious = false;

  // Filters
  filters: AuditLogFilter = {
    page: 1,
    page_size: 50,
    ordering: '-timestamp',
  };

  // Filter options
  actionTypes = ACTION_TYPES;
  requestMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
  successOptions = [
    { value: '', label: 'All' },
    { value: 'true', label: 'Success Only' },
    { value: 'false', label: 'Failed Only' },
  ];

  // Search with debounce
  private searchSubject = new Subject<string>();
  private destroy$ = new Subject<void>();

  // UI state
  showFilters = true;
  showAdvancedFilters = false;
  selectedLog: AuditLog | null = null;
  showDetails = false;

  // Expose Math to template
  Math = Math;

  constructor(
    private auditLogService: AuditLogService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // The adminGuard already checks this, but double-check for safety
    const userRole = localStorage.getItem('current_user_role');
    console.log('AuditLogs - User role:', userRole); // Debug log
    
    if (userRole !== 'admin') {
      console.error('Access denied: User is not admin. Role:', userRole);
      this.router.navigate(['/home']);
      return;
    }

    console.log('Loading audit logs...'); // Debug log
    this.loadAuditLogs();
    this.loadStats();

    // Setup search debounce
    this.searchSubject
      .pipe(debounceTime(500), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((searchTerm) => {
        this.filters.search = searchTerm;
        this.filters.page = 1;
        this.currentPage = 1;
        this.loadAuditLogs();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load audit logs with current filters
   */
  loadAuditLogs(): void {
    this.loading = true;
    this.error = null;

    this.auditLogService
      .getAuditLogs(this.filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.logs = response.results;
          this.totalCount = response.count;
          this.hasNext = !!response.next;
          this.hasPrevious = !!response.previous;
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Failed to load audit logs. Please try again.';
          this.loading = false;
          console.error('Error loading audit logs:', err);
        },
      });
  }

  /**
   * Load audit log statistics
   */
  loadStats(): void {
    this.auditLogService
      .getStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.stats = stats;
        },
        error: (err) => {
          console.error('Error loading stats:', err);
        },
      });
  }

  /**
   * Handle search input
   */
  onSearchChange(searchTerm: string): void {
    this.searchSubject.next(searchTerm);
  }

  /**
   * Apply filters
   */
  applyFilters(): void {
    this.filters.page = 1;
    this.currentPage = 1;
    this.loadAuditLogs();
  }

  /**
   * Clear all filters
   */
  clearFilters(): void {
    this.filters = {
      page: 1,
      page_size: 50,
      ordering: '-timestamp',
    };
    this.currentPage = 1;
    this.loadAuditLogs();
  }

  /**
   * Navigate to next page
   */
  nextPage(): void {
    if (this.hasNext) {
      this.currentPage++;
      this.filters.page = this.currentPage;
      this.loadAuditLogs();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * Navigate to previous page
   */
  previousPage(): void {
    if (this.hasPrevious) {
      this.currentPage--;
      this.filters.page = this.currentPage;
      this.loadAuditLogs();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * Go to specific page
   */
  goToPage(page: number): void {
    this.currentPage = page;
    this.filters.page = page;
    this.loadAuditLogs();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Show log details in modal
   */
  viewDetails(log: AuditLog): void {
    this.selectedLog = log;
    this.showDetails = true;
  }

  /**
   * Close details modal
   */
  closeDetails(): void {
    this.showDetails = false;
    this.selectedLog = null;
  }

  /**
   * Export logs as JSON
   */
  exportJSON(): void {
    if (this.logs.length > 0) {
      this.auditLogService.exportAuditLogs(this.logs);
    }
  }

  /**
   * Export logs as CSV
   */
  exportCSV(): void {
    if (this.logs.length > 0) {
      this.auditLogService.exportAuditLogsCSV(this.logs);
    }
  }

  /**
   * Get CSS class for status badge
   */
  getStatusClass(log: AuditLog): string {
    if (log.is_success) {
      return 'status-success';
    } else {
      return 'status-error';
    }
  }

  /**
   * Get CSS class for action type badge
   */
  getActionClass(actionType: string): string {
    if (actionType.startsWith('auth.')) return 'action-auth';
    if (actionType.startsWith('user.')) return 'action-user';
    if (actionType.startsWith('booking.')) return 'action-booking';
    if (actionType.startsWith('facility.')) return 'action-facility';
    if (actionType.startsWith('group.')) return 'action-group';
    if (actionType.startsWith('discussion.')) return 'action-discussion';
    if (actionType.startsWith('api.')) return 'action-api';
    return 'action-other';
  }

  /**
   * Format timestamp for display
   */
  formatTimestamp(timestamp: string): string {
    const date = new Date(timestamp);
    return date.toLocaleString();
  }

  /**
   * Get total pages
   */
  get totalPages(): number {
    return Math.ceil(this.totalCount / this.pageSize);
  }

  /**
   * Get page numbers for pagination
   */
  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const halfMax = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPage - halfMax);
    let endPage = Math.min(this.totalPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage < maxPagesToShow - 1) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  /**
   * Toggle filters panel
   */
  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  /**
   * Toggle advanced filters
   */
  toggleAdvancedFilters(): void {
    this.showAdvancedFilters = !this.showAdvancedFilters;
  }

  /**
   * Refresh logs
   */
  refresh(): void {
    this.loadAuditLogs();
    this.loadStats();
  }
}
