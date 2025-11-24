import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingService, Booking } from '../services/booking.service';
import { StudyGroupService, StudyGroup } from '../services/study-group.service';
import { Auth } from '../auth/auth';

export interface Facility {
  facility_id?: number;
  name: string;
  type: string;
  capacity: number;
  location: string;
  created_at?: string;
  updated_at?: string;
}

@Component({
  selector: 'app-booking-form',
  imports: [CommonModule, FormsModule],
  templateUrl: './booking-form.html',
  styleUrl: './booking-form.css',
})
export class BookingFormComponent implements OnInit, OnChanges {
  @Input() facility: Facility | null = null;
  @Input() isVisible: boolean = false;
  @Output() bookingCreated = new EventEmitter<Booking>();
  @Output() formClosed = new EventEmitter<void>();

  isLoading = false;
  error = '';
  successMessage = '';
  
  // User's groups where they are admin or mentor
  userManagedGroups: StudyGroup[] = [];
  
  bookingFormData: {
    start_date: string;
    start_time: string;
    end_date: string;
    end_time: string;
    selected_group_id: number | null;
  } = {
    start_date: '',
    start_time: '',
    end_date: '',
    end_time: '',
    selected_group_id: null
  };

  constructor(
    private bookingService: BookingService,
    private studyGroupService: StudyGroupService,
    private auth: Auth
  ) {}

  ngOnInit(): void {
    this.loadUserManagedGroups();
    this.resetBookingForm();
  }

  ngOnChanges(): void {
    // Check if facility type is library and redirect if modal is being opened
    if (this.isVisible && this.facility && this.facility.type === 'library') {
      // Redirect to external library booking system
      window.open('https://apps2.ait.ac.th/librarybooking/groupstudy', '_blank');
      // Close the modal since we're redirecting
      this.closeForm();
    }
  }

  loadUserManagedGroups(): void {
    const currentUserId = this.auth.getCurrentUserId();
    if (!currentUserId) {
      return;
    }

    // Get all study groups and filter for ones where user is admin or mentor
    this.studyGroupService.getStudyGroups().subscribe({
      next: (groups) => {
        // Load members for all groups to check user's role
        const memberRequests = groups.map(group => 
          this.studyGroupService.getGroupMembers(group.group_id!)
        );

        // Use Promise.all to wait for all member requests
        Promise.all(memberRequests.map(req => req.toPromise())).then(memberResponses => {
          this.userManagedGroups = [];
          
          memberResponses.forEach((response, index) => {
            if (response && response.members) {
              const userMembership = response.members.find(member => member.user === currentUserId);
              if (userMembership && (userMembership.role_in_group === 'admin' || userMembership.role_in_group === 'mentor')) {
                this.userManagedGroups.push(groups[index]);
              }
            }
          });
        }).catch(err => {
          console.error('Error loading user managed groups:', err);
        });
      },
      error: (err) => {
        console.error('Error loading groups:', err);
      }
    });
  }

  resetBookingForm(): void {
    // Set default times - next available hour slot for start, automatically +2 hours for end
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0); // Next hour on the hour
    
    const startTime = nextHour;
    const endTime = new Date(nextHour.getTime() + 2 * 60 * 60 * 1000); // Exactly 2 hours later

    this.bookingFormData = {
      start_date: this.formatDateForInput(startTime),
      start_time: this.formatTimeForInput(startTime),
      end_date: this.formatDateForInput(endTime),
      end_time: this.formatTimeForInput(endTime),
      selected_group_id: null
    };
    
    this.error = '';
    this.successMessage = '';
  }

  formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  formatTimeForInput(date: Date): string {
    return date.toTimeString().split(':').slice(0, 2).join(':');
  }

  getCurrentDateString(): string {
    return new Date().toISOString().split('T')[0];
  }

  onStartTimeChange(): void {
    // Automatically set end time to exactly 2 hours after start time
    if (this.bookingFormData.start_date && this.bookingFormData.start_time) {
      const startDateTime = new Date(`${this.bookingFormData.start_date}T${this.bookingFormData.start_time}:00`);
      const endDateTime = new Date(startDateTime.getTime() + 2 * 60 * 60 * 1000); // Add exactly 2 hours
      
      this.bookingFormData.end_date = this.formatDateForInput(endDateTime);
      this.bookingFormData.end_time = this.formatTimeForInput(endDateTime);
    }
  }

  onStartDateChange(): void {
    // Also update end time when start date changes
    this.onStartTimeChange();
  }

  validateTimeSlot(): boolean {
    if (!this.bookingFormData.start_date || !this.bookingFormData.start_time) {
      return false;
    }

    const startDateTime = new Date(`${this.bookingFormData.start_date}T${this.bookingFormData.start_time}:00`);
    const endDateTime = new Date(`${this.bookingFormData.end_date}T${this.bookingFormData.end_time}:00`);
    
    // Validate start time is on the hour
    if (startDateTime.getMinutes() !== 0) {
      this.error = 'Booking must start on the hour (e.g., 9:00, 10:00, etc.).';
      return false;
    }

    // Validate not in the past
    const now = new Date();
    if (startDateTime < now) {
      this.error = 'Start time cannot be in the past.';
      return false;
    }

    // Validate library hours: 8 AM to 10 PM
    const startHour = startDateTime.getHours();
    const endHour = endDateTime.getHours();
    
    if (startHour < 8 || startHour >= 20) {
      this.error = 'Bookings must start between 8:00 AM and 8:00 PM. Facilities operate from 8:00 AM to 10:00 PM (library hours).';
      return false;
    }
    
    if (endHour > 22 || (endHour === 22 && endDateTime.getMinutes() > 0)) {
      this.error = 'Bookings must end by 10:00 PM (library hours).';
      return false;
    }

    return true;
  }

  submitBooking(): void {
    if (!this.facility) {
      this.error = 'No facility selected for booking.';
      return;
    }

    // Validate form data
    if (!this.bookingFormData.start_date || !this.bookingFormData.start_time ||
        !this.bookingFormData.end_date || !this.bookingFormData.end_time) {
      this.error = 'Please fill in all date and time fields.';
      return;
    }

    // Validate group selection
    if (!this.bookingFormData.selected_group_id) {
      this.error = 'Please select a group for the booking. You can only book facilities for groups where you are an admin or mentor.';
      return;
    }

    // Validate time slot constraints
    if (!this.validateTimeSlot()) {
      return;
    }

    // Create datetime strings in ISO format
    const startDateTime = new Date(`${this.bookingFormData.start_date}T${this.bookingFormData.start_time}:00`);
    const endDateTime = new Date(`${this.bookingFormData.end_date}T${this.bookingFormData.end_time}:00`);

    // Final validation - ensure exactly 2 hours
    const durationHours = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60 * 60);

    if (Math.abs(durationHours - 2) > 0.01) { // Allow small floating point differences
      this.error = 'Booking duration must be exactly 2 hours.';
      return;
    }

    // Create booking object with ISO datetime strings
    const booking: Booking = {
      facility: this.facility.facility_id!,
      start_time: startDateTime.toISOString(),
      end_time: endDateTime.toISOString(),
      status: 'pending',
      group: this.bookingFormData.selected_group_id
    };

    this.isLoading = true;
    this.error = '';

    console.log('Submitting booking:', booking);

    this.bookingService.createBooking(booking).subscribe({
      next: (createdBooking) => {
        this.successMessage = `Booking created successfully for ${this.facility?.name}!`;
        this.bookingCreated.emit(createdBooking);
        setTimeout(() => {
          this.closeForm();
        }, 2000);
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error creating booking:', err);
        
        // Handle different error formats
        if (err.error) {
          if (typeof err.error === 'string') {
            this.error = err.error;
          } else if (err.error.non_field_errors) {
            this.error = Array.isArray(err.error.non_field_errors) 
              ? err.error.non_field_errors[0] 
              : err.error.non_field_errors;
          } else if (err.error.detail) {
            this.error = err.error.detail;
          } else if (err.error.error) {
            this.error = err.error.error;
          } else {
            // Try to extract first error message from error object
            const firstKey = Object.keys(err.error)[0];
            if (firstKey) {
              const errorValue = err.error[firstKey];
              this.error = Array.isArray(errorValue) ? errorValue[0] : errorValue;
            } else {
              this.error = 'Failed to create booking. Please try again.';
            }
          }
        } else {
          this.error = err.message || 'Failed to create booking. Please try again.';
        }
      }
    });
  }

  closeForm(): void {
    this.formClosed.emit();
    this.resetBookingForm();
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

  dismissMessage(): void {
    this.error = '';
    this.successMessage = '';
  }

  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }
}