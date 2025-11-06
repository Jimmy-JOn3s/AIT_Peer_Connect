import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminUserService, User } from '../services/admin-user.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-users.html',
  styleUrls: ['./admin-users.css']
})
export class AdminUsersComponent implements OnInit {
  private userService = inject(AdminUserService);

  users: User[] = [];
  filteredUsers: User[] = [];
  loading = true;
  error: string | null = null;

  searchQuery = '';
  filterRole = '';
  showCreateModal = false;
  showEditModal = false;
  selectedUser: User | null = null;

  newUser = {
    username: '',
    email: '',
    password: '',
    role: 'user'
  };

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.error = null;

    this.userService.getAllUsers().subscribe({
      next: (data) => {
        this.users = Array.isArray(data) ? data : (data.results || []);
        this.filteredUsers = [...this.users];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.error = 'Failed to load users';
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredUsers = this.users.filter(user => {
      const matchesSearch = !this.searchQuery || 
        user.username.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      const matchesRole = !this.filterRole || user.role === this.filterRole;

      return matchesSearch && matchesRole;
    });
  }

  openCreateModal(): void {
    this.newUser = { username: '', email: '', password: '', role: 'user' };
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  createUser(): void {
    this.userService.createUser(this.newUser).subscribe({
      next: (user) => {
        this.users.push(user);
        this.applyFilters();
        this.closeCreateModal();
        alert('User created successfully!');
      },
      error: (err) => {
        console.error('Error creating user:', err);
        alert('Failed to create user: ' + (err.error?.message || 'Unknown error'));
      }
    });
  }

  openEditModal(user: User): void {
    this.selectedUser = { ...user };
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedUser = null;
  }

  updateUser(): void {
    if (!this.selectedUser) return;

    this.userService.updateUser(this.selectedUser.id, this.selectedUser).subscribe({
      next: (updatedUser) => {
        const index = this.users.findIndex(u => u.id === updatedUser.id);
        if (index !== -1) {
          this.users[index] = updatedUser;
          this.applyFilters();
        }
        this.closeEditModal();
        alert('User updated successfully!');
      },
      error: (err) => {
        console.error('Error updating user:', err);
        alert('Failed to update user');
      }
    });
  }

  deleteUser(userId: number): void {
    if (!confirm('Are you sure you want to delete this user?')) return;

    this.userService.deleteUser(userId).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id !== userId);
        this.applyFilters();
        alert('User deleted successfully!');
      },
      error: (err) => {
        console.error('Error deleting user:', err);
        alert('Failed to delete user');
      }
    });
  }

  changeRole(user: User, newRole: string): void {
    this.userService.changeUserRole(user.id, newRole).subscribe({
      next: (updatedUser) => {
        const index = this.users.findIndex(u => u.id === updatedUser.id);
        if (index !== -1) {
          this.users[index] = updatedUser;
          this.applyFilters();
        }
        alert('User role updated successfully!');
      },
      error: (err) => {
        console.error('Error changing role:', err);
        alert('Failed to change user role');
      }
    });
  }
}
