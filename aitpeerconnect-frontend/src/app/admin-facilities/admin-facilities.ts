import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminFacilityService, AdminFacility } from '../services/admin-facility.service';

@Component({
  selector: 'app-admin-facilities',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-facilities.html',
  styleUrls: ['./admin-facilities.css']
})
export class AdminFacilitiesComponent implements OnInit {
  private facilityService = inject(AdminFacilityService);

  facilities: AdminFacility[] = [];
  filteredFacilities: AdminFacility[] = [];
  loading = true;
  error: string | null = null;

  searchQuery = '';
  filterType = '';
  filterAvailable: string = '';
  showCreateModal = false;
  showEditModal = false;
  selectedFacility: AdminFacility | null = null;

  newFacility = {
    name: '',
    type: '',
    capacity: 0,
    location: '',
    available: true,
    description: ''
  };

  ngOnInit(): void {
    this.loadFacilities();
  }

  loadFacilities(): void {
    this.loading = true;
    this.error = null;

    this.facilityService.getAllFacilities().subscribe({
      next: (data) => {
        this.facilities = data;
        this.filteredFacilities = [...this.facilities];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading facilities:', err);
        this.error = 'Failed to load facilities';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredFacilities = this.facilities.filter(facility => {
      const matchesSearch = !this.searchQuery || 
        facility.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        facility.location.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      const matchesType = !this.filterType || facility.type === this.filterType;
      
      let matchesAvailable = true;
      if (this.filterAvailable === 'true') matchesAvailable = facility.available;
      if (this.filterAvailable === 'false') matchesAvailable = !facility.available;

      return matchesSearch && matchesType && matchesAvailable;
    });
  }

  openCreateModal(): void {
    this.newFacility = { name: '', type: '', capacity: 0, location: '', available: true, description: '' };
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  createFacility(): void {
    this.facilityService.createFacility(this.newFacility).subscribe({
      next: (facility) => {
        this.facilities.push(facility);
        this.applyFilters();
        this.closeCreateModal();
        alert('Facility created successfully!');
      },
      error: (err) => {
        console.error('Error creating facility:', err);
        alert('Failed to create facility');
      }
    });
  }

  openEditModal(facility: AdminFacility): void {
    this.selectedFacility = { ...facility };
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedFacility = null;
  }

  updateFacility(): void {
    if (!this.selectedFacility) return;

    this.facilityService.updateFacility(this.selectedFacility.id, this.selectedFacility).subscribe({
      next: (updatedFacility) => {
        const index = this.facilities.findIndex(f => f.id === updatedFacility.id);
        if (index !== -1) {
          this.facilities[index] = updatedFacility;
          this.applyFilters();
        }
        this.closeEditModal();
        alert('Facility updated successfully!');
      },
      error: (err) => {
        console.error('Error updating facility:', err);
        alert('Failed to update facility');
      }
    });
  }

  deleteFacility(facilityId: number): void {
    if (!confirm('Are you sure you want to delete this facility?')) return;

    this.facilityService.deleteFacility(facilityId).subscribe({
      next: () => {
        this.facilities = this.facilities.filter(f => f.id !== facilityId);
        this.applyFilters();
        alert('Facility deleted successfully!');
      },
      error: (err) => {
        console.error('Error deleting facility:', err);
        alert('Failed to delete facility');
      }
    });
  }

  toggleAvailability(facility: AdminFacility): void {
    this.facilityService.toggleAvailability(facility.id, !facility.available).subscribe({
      next: (updatedFacility) => {
        const index = this.facilities.findIndex(f => f.id === updatedFacility.id);
        if (index !== -1) {
          this.facilities[index] = updatedFacility;
          this.applyFilters();
        }
        alert('Facility availability updated!');
      },
      error: (err) => {
        console.error('Error toggling availability:', err);
        alert('Failed to update facility availability');
      }
    });
  }
}
