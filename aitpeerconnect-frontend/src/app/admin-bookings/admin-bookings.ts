import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BookingService } from '../services/booking.service';
import { FacilityService, Facility } from '../services/facility.service';
import { StudyGroupService, StudyGroup } from '../services/study-group.service';
import { Auth } from '../auth/auth';
import { NavbarComponent } from '../navbar/navbar';

interface AdminBooking {
  booking_id: number;
  facility_name: string;
  facility_type: string;
  user_name: string;
  group_name: string;
  start_time: string;
  end_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
}

interface AdminBookingsResponse {
  bookings: AdminBooking[];
  count: number;
  filters_applied: BookingFilters;
}

interface BookingFilters {
  status: string;
  facility_id: string;
  group_id: string;
  user_id: string;
  from_date: string;
  to_date: string;
}

@Component({
  selector: 'app-admin-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, NavbarComponent],
  templateUrl: './admin-bookings.html',
  styleUrls: ['./admin-bookings.css']
})
export class AdminBookingsComponent implements OnInit {
  private bookingService = inject(BookingService);
  private facilityService = inject(FacilityService);
  private studyGroupService = inject(StudyGroupService);
  private authService = inject(Auth);

  bookings: AdminBooking[] = [];
  facilities: Facility[] = [];
  groups: StudyGroup[] = [];
  loading = false;
  message = '';
  messageType: 'success' | 'error' | '' = '';
  totalBookings = 0;
  // Pagination

Math = Math;
  pageSize = 10;
  currentPage = 1;
  
  filters: BookingFilters = {
    status: '',
    facility_id: '',
    group_id: '',
    user_id: '',
    from_date: '',
    to_date: ''
  };

  statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' }
  ];

  ngOnInit() {
    this.loadFacilities();
    this.loadGroups();
    this.loadBookings();
  }

  loadFacilities() {
    this.facilityService.getFacilities().subscribe({
      next: (response: Facility[]) => {
        this.facilities = response;
      },
      error: (error) => {
        console.error('Error loading facilities:', error);
        this.showMessage('Error loading facilities', 'error');
      }
    });
  }

  loadGroups() {
    this.studyGroupService.getStudyGroups().subscribe({
      next: (response: StudyGroup[]) => {
        this.groups = response;
      },
      error: (error) => {
        console.error('Error loading groups:', error);
        this.showMessage('Error loading groups', 'error');
      }
    });
  }

  loadBookings() {
    this.loading = true;
    this.message = '';

    // Create filters object for the service
    const activeFilters: any = {};
    if (this.filters.status) activeFilters.status = this.filters.status;
    if (this.filters.facility_id) activeFilters.facility_id = this.filters.facility_id;
    if (this.filters.group_id) activeFilters.group_id = this.filters.group_id;
    if (this.filters.user_id) activeFilters.user_id = this.filters.user_id;
    if (this.filters.from_date) activeFilters.from_date = this.filters.from_date;
    if (this.filters.to_date) activeFilters.to_date = this.filters.to_date;

    this.bookingService.getAdminBookings(Object.keys(activeFilters).length > 0 ? activeFilters : undefined).subscribe({
      next: (response: AdminBookingsResponse) => {
        this.bookings = response.bookings || [];
        this.totalBookings = response.count || this.bookings.length || 0;
        this.currentPage = 1;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading bookings:', error);
        this.showMessage('Error loading bookings: ' + (error.error?.detail || error.message), 'error');
        this.loading = false;
      }
    });
  }

  updateBookingStatus(bookingId: number, newStatus: string) {
    if (!confirm(`Are you sure you want to change this booking status to ${newStatus}?`)) {
      return;
    }

    this.bookingService.updateBookingStatus(bookingId, newStatus as 'pending' | 'confirmed' | 'cancelled' | 'completed').subscribe({
      next: (response) => {
        this.showMessage(`Booking status updated to ${newStatus} successfully`, 'success');
        this.loadBookings(); // Reload to show updated status
      },
      error: (error) => {
        console.error('Error updating booking status:', error);
        this.showMessage('Error updating booking status: ' + (error.error?.error || error.message), 'error');
      }
    });
  }

  applyFilters() {
    this.loadBookings();
  }

  clearFilters() {
    this.filters = {
      status: '',
      facility_id: '',
      group_id: '',
      user_id: '',
      from_date: '',
      to_date: ''
    };
    this.loadBookings();
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'pending': return 'status-pending';
      case 'confirmed': return 'status-confirmed';
      case 'cancelled': return 'status-cancelled';
      case 'completed': return 'status-completed';
      default: return '';
    }
  }

  formatDateTime(datetime: string): string {
    return new Date(datetime).toLocaleString();
  }

  formatTime(datetime: string): string {
    return new Date(datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  formatDate(datetime: string): string {
    return new Date(datetime).toLocaleDateString();
  }

  showMessage(text: string, type: 'success' | 'error') {
    this.message = text;
    this.messageType = type;
    setTimeout(() => {
      this.message = '';
      this.messageType = '';
    }, 5000);
  }

  closeMessage() {
    this.message = '';
    this.messageType = '';
  }

  // Pagination helpers
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.bookings.length / this.pageSize));
  }

  get pagedBookings(): AdminBooking[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.bookings.slice(start, start + this.pageSize);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  prevPage(): void { this.goToPage(this.currentPage - 1); }
  nextPage(): void { this.goToPage(this.currentPage + 1); }
}