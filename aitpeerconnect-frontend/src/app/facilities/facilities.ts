import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FacilityService, Facility } from '../services/facility.service';
import { Booking } from '../services/booking.service';
import { Auth } from '../auth/auth';
import { BookingFormComponent } from '../booking-form/booking-form';

@Component({
  selector: 'app-facilities',
  imports: [CommonModule, FormsModule, BookingFormComponent],
  templateUrl: './facilities.html',
  styleUrl: './facilities.css',
})
export class Facilities implements OnInit {
  facilities: Facility[] = [];
  filteredFacilities: Facility[] = [];
  availableFacilities: Facility[] = [];
  // Pagination

  Math = Math;
  pageSize = 9;
  currentPage = 1;
  isLoading = false;
  error = '';
  successMessage = '';
  searchTerm = '';



  // View details modal
  showDetailsModal = false;
  selectedFacility: Facility | null = null;

  // Filter options
  filterByType = '';
  showOnlyAvailable = false;

  // Booking modal
  showBookingModal = false;
  selectedFacilityForBooking: Facility | null = null;

  constructor(
    private facilityService: FacilityService,
    private auth: Auth
  ) {}

  ngOnInit(): void {
    this.loadFacilities();
    this.loadAvailableFacilities();
  }

  loadFacilities(): void {
    this.isLoading = true;
    this.error = '';
    
    this.facilityService.getFacilities().subscribe({
      next: (facilities) => {
        this.facilities = facilities;
        // Merge booking data if available facilities already loaded
        if (this.availableFacilities.length > 0) {
          this.mergeFacilityData();
        }
        this.currentPage = 1;
        this.filterFacilities();
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load facilities. Please try again.';
        this.isLoading = false;
        console.error('Error loading facilities:', err);
      }
    });
  }

  loadAvailableFacilities(): void {
    this.facilityService.getAvailableFacilities().subscribe({
      next: (response) => {
        this.availableFacilities = response.available_facilities;
        // Merge booking data into facilities array
        this.mergeFacilityData();
        this.currentPage = 1;
        this.filterFacilities();
      },
      error: (err) => {
        console.warn('Failed to load available facilities:', err);
      }
    });
  }

  mergeFacilityData(): void {
    // Create a map of available facilities with their extended data
    const availableMap = new Map(
      this.availableFacilities.map(f => [f.facility_id, f])
    );

    // Merge the data into the main facilities array
    this.facilities = this.facilities.map(facility => {
      const availableData = availableMap.get(facility.facility_id);
      if (availableData) {
        return {
          ...facility,
          available_now: availableData.available_now,
          current_slot: availableData.current_slot,
          booked_by: availableData.booked_by,
          redis_sync: availableData.redis_sync,
          todays_bookings: availableData.todays_bookings,
          total_bookings_today: availableData.total_bookings_today
        };
      }
      return facility;
    });
  }

  filterFacilities(): void {
    let filtered = [...this.facilities];

    // Search filter
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(facility =>
        facility.name.toLowerCase().includes(term) ||
        facility.location.toLowerCase().includes(term) ||
        facility.type.toLowerCase().includes(term)
      );
    }

    // Type filter
    if (this.filterByType) {
      filtered = filtered.filter(facility => facility.type === this.filterByType);
    }

    // Availability filter
    if (this.showOnlyAvailable) {
      const availableIds = this.availableFacilities.map(f => f.facility_id);
      filtered = filtered.filter(facility => availableIds.includes(facility.facility_id));
    }

    this.filteredFacilities = filtered;
    this.currentPage = 1;
  }

  // Pagination helpers
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredFacilities.length / this.pageSize));
  }

  get pagedFacilities(): Facility[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredFacilities.slice(start, start + this.pageSize);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  prevPage(): void { this.goToPage(this.currentPage - 1); }
  nextPage(): void { this.goToPage(this.currentPage + 1); }

  showFacilityDetails(facility: Facility): void {
    this.selectedFacility = facility;
    this.showDetailsModal = true;
    this.error = '';
    this.successMessage = '';
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedFacility = null;
  }

  dismissMessage(): void {
    this.error = '';
    this.successMessage = '';
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  isAdmin(): boolean {
    return this.auth.isAdmin();
  }

  getFacilityTypeLabel(type: string): string {
    const typeLabels: {[key: string]: string} = {
      'room': 'Study Room',
      'lab': 'Computer Lab',
      'library': 'Library Space',
      'conference': 'Conference Room',
      'other': 'Other'
    };
    return typeLabels[type] || type;
  }

  isFacilityAvailable(facility: Facility): boolean {
    return this.availableFacilities.some(af => af.facility_id === facility.facility_id);
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  onTypeFilterChange(): void {
    this.filterFacilities();
  }

  onAvailabilityFilterChange(): void {
    this.filterFacilities();
  }

  // Booking-related methods
  showBookingForm(facility: Facility): void {
    if (!this.isLoggedIn()) {
      this.error = 'Please log in to book a facility.';
      return;
    }

    if (!this.isFacilityAvailable(facility)) {
      this.error = 'This facility is currently not available for booking.';
      return;
    }

    this.selectedFacilityForBooking = facility;
    this.showBookingModal = true;
  }

  onBookingCreated(booking: Booking): void {
    this.successMessage = `Booking created successfully for ${this.selectedFacilityForBooking?.name}!`;
    this.loadAvailableFacilities(); // Refresh availability and merge data
    this.closeBookingModal();
  }

  closeBookingModal(): void {
    this.showBookingModal = false;
    this.selectedFacilityForBooking = null;
  }
}
