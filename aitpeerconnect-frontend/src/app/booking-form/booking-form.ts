import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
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
export class BookingFormComponent implements OnInit {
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

    // Create datetime strings
    const startDateTime = `${this.bookingFormData.start_date}T${this.bookingFormData.start_time}:00`;
    const endDateTime = `${this.bookingFormData.end_date}T${this.bookingFormData.end_time}:00`;

    // Final validation - ensure exactly 2 hours
    const startTime = new Date(startDateTime);
    const endTime = new Date(endDateTime);
    const durationHours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    if (Math.abs(durationHours - 2) > 0.01) { // Allow small floating point differences
      this.error = 'Booking duration must be exactly 2 hours.';
      return;
    }

    // Create booking object
    const booking: Booking = {
      facility: this.facility.facility_id!,
      start_time: startDateTime,
      end_time: endDateTime,
      status: 'pending',
      group: this.bookingFormData.selected_group_id
    };

    this.isLoading = true;
    this.error = '';

    this.bookingService.createBooking(booking).subscribe({
      next: (createdBooking) => {
        this.successMessage = `Booking created successfully for ${this.facility?.name}!`;
        this.bookingCreated.emit(createdBooking);
        this.closeForm();
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        if (err.error?.non_field_errors) {
          this.error = err.error.non_field_errors[0];
        } else if (err.error?.detail) {
          this.error = err.error.detail;
        } else if (err.error?.error) {
          this.error = err.error.error;
        } else {
          this.error = 'Failed to create booking. Please try again.';
        }
        console.error('Error creating booking:', err);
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