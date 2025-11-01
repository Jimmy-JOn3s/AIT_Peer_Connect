import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingService, Booking } from '../services/booking.service';
import { Auth } from '../auth/auth';
import { NavbarComponent } from '../navbar/navbar';

@Component({
  selector: 'app-user-bookings',
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './user-bookings.html',
  styleUrl: './user-bookings.css',
})
export class UserBookings implements OnInit {
  bookings: Booking[] = [];
  filteredBookings: Booking[] = [];
  isLoading = false;
  error = '';
  successMessage = '';
  
  // Filter options
  filterByStatus = '';
  searchTerm = '';
  
  // Status options for filtering
  statusOptions = [
    { value: '', label: 'All Bookings' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' }
  ];

  constructor(
    private bookingService: BookingService,
    private auth: Auth
  ) {}
    Math = Math;
  // Pagination
  pageSize = 5;
  upcomingPage = 1;
  pastPage = 1;

  ngOnInit(): void {
    if (!this.auth.isLoggedIn()) {
      this.error = 'Please log in to view your bookings.';
      return;
    }
    
    this.loadUserBookings();
  }

  loadUserBookings(): void {
    this.isLoading = true;
    this.error = '';
    
    this.bookingService.getMyBookings().subscribe({
      next: (response) => {
        this.bookings = response.bookings;
        this.upcomingPage = 1;
        this.pastPage = 1;
        this.filterBookings();
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load your bookings. Please try again.';
        this.isLoading = false;
        console.error('Error loading bookings:', err);
      }
    });
  }

  filterBookings(): void {
    let filtered = [...this.bookings];

    // Status filter
    if (this.filterByStatus) {
      filtered = filtered.filter(booking => booking.status === this.filterByStatus);
    }

    // Search filter
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(booking =>
        booking.facility_name?.toLowerCase().includes(term) ||
        this.formatDate(booking.start_time).toLowerCase().includes(term) ||
        booking.status.toLowerCase().includes(term)
      );
    }

    // Sort by start time (newest first)
    filtered.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

    this.filteredBookings = filtered;
    this.upcomingPage = 1;
    this.pastPage = 1;
  }

  // Pagination helpers for upcoming/past
  get upcomingTotalPages(): number {
    return Math.max(1, Math.ceil(this.getUpcomingBookings().length / this.pageSize));
  }

  get pastTotalPages(): number {
    return Math.max(1, Math.ceil(this.getPastBookings().length / this.pageSize));
  }

  goToUpcomingPage(page: number): void {
    if (page < 1 || page > this.upcomingTotalPages) return;
    this.upcomingPage = page;
  }

  goToPastPage(page: number): void {
    if (page < 1 || page > this.pastTotalPages) return;
    this.pastPage = page;
  }

  prevUpcoming(): void { this.goToUpcomingPage(this.upcomingPage - 1); }
  nextUpcoming(): void { this.goToUpcomingPage(this.upcomingPage + 1); }

  prevPast(): void { this.goToPastPage(this.pastPage - 1); }
  nextPast(): void { this.goToPastPage(this.pastPage + 1); }

  cancelBooking(booking: Booking): void {
    if (!booking.booking_id) {
      this.error = 'Invalid booking ID.';
      return;
    }

    if (booking.status === 'cancelled') {
      this.error = 'This booking is already cancelled.';
      return;
    }

    if (booking.status === 'completed') {
      this.error = 'Cannot cancel a completed booking.';
      return;
    }

    // Check if booking is in the past
    const startTime = new Date(booking.start_time);
    const now = new Date();
    if (startTime < now) {
      this.error = 'Cannot cancel bookings that have already started.';
      return;
    }

    if (!confirm(`Are you sure you want to cancel your booking for ${booking.facility_name}?`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.bookingService.cancelBooking(booking.booking_id).subscribe({
      next: (updatedBooking) => {
        // Update the booking in our local array
        const index = this.bookings.findIndex(b => b.booking_id === booking.booking_id);
        if (index !== -1) {
          this.bookings[index] = updatedBooking;
          this.filterBookings();
        }
        
        this.successMessage = `Booking for ${booking.facility_name} has been cancelled.`;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to cancel booking. Please try again.';
        this.isLoading = false;
        console.error('Error cancelling booking:', err);
      }
    });
  }

  canCancelBooking(booking: Booking): boolean {
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return false;
    }
    
    // Check if booking is in the future
    const startTime = new Date(booking.start_time);
    const now = new Date();
    return startTime > now;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'confirmed':
        return 'status-confirmed';
      case 'pending':
        return 'status-pending';
      case 'cancelled':
        return 'status-cancelled';
      case 'completed':
        return 'status-completed';
      default:
        return '';
    }
  }

  getStatusLabel(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatDuration(booking: Booking): string {
    const start = new Date(booking.start_time);
    const end = new Date(booking.end_time);
    const durationMs = end.getTime() - start.getTime();
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0 && minutes > 0) {
      return `${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${minutes}m`;
    }
  }

  isUpcoming(booking: Booking): boolean {
    const startTime = new Date(booking.start_time);
    const now = new Date();
    return startTime > now;
  }

  isPast(booking: Booking): boolean {
    const endTime = new Date(booking.end_time);
    const now = new Date();
    return endTime < now;
  }

  onStatusFilterChange(): void {
    this.filterBookings();
  }

  onSearchChange(): void {
    this.filterBookings();
  }

  dismissMessage(): void {
    this.error = '';
    this.successMessage = '';
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  hasUpcomingBookings(): boolean {
    return this.filteredBookings.some(booking => this.isUpcoming(booking));
  }

  hasPastBookings(): boolean {
    return this.filteredBookings.some(booking => this.isPast(booking));
  }

  getUpcomingBookings(): Booking[] {
    return this.filteredBookings.filter(booking => this.isUpcoming(booking));
  }

  getPastBookings(): Booking[] {
    return this.filteredBookings.filter(booking => this.isPast(booking));
  }
}