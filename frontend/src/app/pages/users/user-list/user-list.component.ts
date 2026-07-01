import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { UserService, UserListParams } from '../../../services/user.service';
import { NotificationService } from '../../../services/notification.service';
import { User } from '../../../models/user.model';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.css']
})
export class UserListComponent implements OnInit, OnDestroy {
  users: User[] = [];
  total = 0;
  page = 1;
  pageSize = 10;
  search = '';
  sortBy = '';
  sortOrder: 'asc' | 'desc' | '' = '';
  countryFilter = '';
  educationFilter = '';
  statusFilter = '';
  loading = false;
  errorMessage = '';

  readonly pageSizeOptions = [5, 10, 25, 50];

  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject$ = new Subject<string>();

  constructor(
    private readonly userService: UserService,
    private readonly router: Router,
    private readonly notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.searchSubject$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((term: string) => {
        this.search = term;
        this.page = 1;
        this.loadUsers();
      });

    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.errorMessage = '';

    const params: UserListParams = {
      page: this.page,
      pageSize: this.pageSize,
      search: this.search,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder,
      country: this.countryFilter,
      education: this.educationFilter,
      status: this.statusFilter
    };

    this.userService
      .listUsers(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.users = response.items ?? [];
          this.total = response.total ?? 0;
          this.loading = false;
        },
        error: (err: HttpErrorResponse) => {
          this.loading = false;
          this.errorMessage = 'Failed to load users. Please try again.';
          this.notificationService.error(this.errorMessage);
        }
      });
  }

  onSearch(term: string): void {
    this.searchSubject$.next(term);
  }

  onSort(column: string): void {
    if (this.sortBy === column) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortOrder = 'asc';
    }
    this.page = 1;
    this.loadUsers();
  }

  getSortIcon(column: string): string {
    if (this.sortBy !== column) {
      return '↕';
    }
    return this.sortOrder === 'asc' ? '↑' : '↓';
  }

  onFilter(): void {
    this.page = 1;
    this.loadUsers();
  }

  onPageChange(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) {
      return;
    }
    this.page = newPage;
    this.loadUsers();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.loadUsers();
  }

  onDeactivate(id: string): void {
    if (!confirm('Are you sure you want to deactivate this user?')) {
      return;
    }

    this.userService
      .deactivateUser(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.notificationService.success('User deactivated successfully.');
          this.loadUsers();
        },
        error: (err: HttpErrorResponse) => {
          this.notificationService.error('Failed to deactivate user.');
        }
      });
  }

  onActivate(id: string): void {
    this.userService
      .activateUser(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.notificationService.success('User activated successfully.');
          this.loadUsers();
        },
        error: (err: HttpErrorResponse) => {
          this.notificationService.error('Failed to activate user.');
        }
      });
  }

  navigateToCreate(): void {
    this.router.navigate(['/users/new']);
  }

  navigateToEdit(id: string): void {
    this.router.navigate(['/users', id, 'edit']);
  }

  maskAadhaar(value: string): string {
    if (!value || value.length < 4) {
      return value ?? '';
    }
    const last4 = value.slice(-4);
    return `***-****-${last4}`;
  }

  maskPan(value: string): string {
    if (!value || value.length < 4) {
      return value ?? '';
    }
    const last4 = value.slice(-4);
    return `******${last4}`;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get startRecord(): number {
    return this.total === 0 ? 0 : (this.page - 1) * this.pageSize + 1;
  }

  get endRecord(): number {
    return Math.min(this.page * this.pageSize, this.total);
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.page - Math.floor(maxVisible / 2));
    const end = Math.min(this.totalPages, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  trackByUserId(index: number, user: User): string {
    return user.id;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
