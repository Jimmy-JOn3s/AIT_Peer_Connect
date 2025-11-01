import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FacilityService, Facility } from '../services/facility.service';
import { Booking } from '../services/booking.service';
import { Auth } from '../auth/auth';
import { NavbarComponent } from '../navbar/navbar';
import { BookingFormComponent } from '../booking-form/booking-form';

@Component({
  selector: 'app-facilities',
  imports: [CommonModule, FormsModule, NavbarComponent, BookingFormComponent],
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

  // Form data
  showForm = false;
  editingFacility: Facility | null = null;
  formData: Facility = {
    name: '',
    type: 'room',
    capacity: 1,
    location: ''
  };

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
        this.currentPage = 1;
        this.filterFacilities();
      },
      error: (err) => {
        console.warn('Failed to load available facilities:', err);
      }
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

  showCreateForm(): void {
    if (!this.isAdmin()) {
      this.error = 'Only administrators can create facilities.';
      return;
    }
    this.editingFacility = null;
    this.formData = {
      name: '',
      type: 'room',
      capacity: 1,
      location: ''
    };
    this.showForm = true;
    this.error = '';
    this.successMessage = '';
  }

  showEditForm(facility: Facility): void {
    if (!this.isAdmin()) {
      this.error = 'Only administrators can edit facilities.';
      return;
    }
    this.editingFacility = facility;
    this.formData = {
      name: facility.name,
      type: facility.type,
      capacity: facility.capacity,
      location: facility.location
    };
    this.showForm = true;
    this.error = '';
    this.successMessage = '';
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingFacility = null;
    this.formData = {
      name: '',
      type: 'room',
      capacity: 1,
      location: ''
    };
    this.error = '';
    this.successMessage = '';
  }

  saveFacility(): void {
    if (!this.formData.name.trim() || !this.formData.location.trim() || this.formData.capacity < 1) {
      this.error = 'Please fill in all required fields with valid values.';
      return;
    }

    if (!this.isAdmin()) {
      this.error = 'Only administrators can save facilities.';
      return;
    }

    this.isLoading = true;
    this.error = '';

    if (this.editingFacility) {
      // Update existing facility
      this.facilityService.updateFacility(this.editingFacility.facility_id!, this.formData).subscribe({
        next: (updatedFacility) => {
          const index = this.facilities.findIndex(f => f.facility_id === updatedFacility.facility_id);
          if (index !== -1) {
            this.facilities[index] = updatedFacility;
            this.filterFacilities();
          }
          this.successMessage = 'Facility updated successfully!';
          this.cancelForm();
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 403) {
            this.error = 'You do not have permission to update facilities.';
          } else {
            this.error = 'Failed to update facility. Please try again.';
          }
          this.isLoading = false;
          console.error('Error updating facility:', err);
        }
      });
    } else {
      // Create new facility
      this.facilityService.createFacility(this.formData).subscribe({
        next: (newFacility) => {
          this.facilities.push(newFacility);
          this.filterFacilities();
          this.successMessage = 'Facility created successfully!';
          this.cancelForm();
          this.isLoading = false;
        },
        error: (err) => {
          if (err.status === 403) {
            this.error = 'You do not have permission to create facilities.';
          } else {
            this.error = 'Failed to create facility. Please try again.';
          }
          this.isLoading = false;
          console.error('Error creating facility:', err);
        }
      });
    }
  }

  deleteFacility(facility: Facility): void {
    if (!this.isAdmin()) {
      this.error = 'Only administrators can delete facilities.';
      return;
    }

    if (!confirm(`Are you sure you want to delete "${facility.name}"? This action cannot be undone.`)) {
      return;
    }

    this.isLoading = true;
    this.error = '';

    this.facilityService.deleteFacility(facility.facility_id!).subscribe({
      next: () => {
        this.facilities = this.facilities.filter(f => f.facility_id !== facility.facility_id);
        this.filterFacilities();
        this.successMessage = 'Facility deleted successfully!';
        this.isLoading = false;
      },
      error: (err) => {
        if (err.status === 403) {
          this.error = 'You do not have permission to delete facilities.';
        } else {
          this.error = 'Failed to delete facility. Please try again.';
        }
        this.isLoading = false;
        console.error('Error deleting facility:', err);
      }
    });
  }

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
    this.loadAvailableFacilities(); // Refresh availability
    this.closeBookingModal();
  }

  closeBookingModal(): void {
    this.showBookingModal = false;
    this.selectedFacilityForBooking = null;
  }
}
