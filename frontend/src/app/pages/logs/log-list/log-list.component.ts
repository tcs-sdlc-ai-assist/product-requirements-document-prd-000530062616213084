import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { LogService } from '../../../services/log.service';
import { LogEntry, LogQueryParams } from '../../../models/log.model';

export const LOG_ACTIONS: string[] = [
  'LoginSuccess',
  'LoginFailure',
  'CreateUser',
  'UpdateUser',
  'DeleteUser',
  'RestoreUser',
  'UpdateProfile',
  'ChangePassword'
];

export const LOG_STATUSES: string[] = ['Success', 'Failure'];

const ACTION_LABELS: Record<string, string> = {
  LoginSuccess: 'Login Success',
  LoginFailure: 'Login Failure',
  CreateUser: 'Create User',
  UpdateUser: 'Update User',
  DeleteUser: 'Delete User',
  RestoreUser: 'Restore User',
  UpdateProfile: 'Update Profile',
  ChangePassword: 'Change Password'
};

@Component({
  selector: 'app-log-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './log-list.component.html',
  styleUrls: ['./log-list.component.css']
})
export class LogListComponent implements OnInit, OnDestroy {
  logs: LogEntry[] = [];
  total = 0;
  page = 1;
  pageSize = 10;
  userIdFilter = '';
  actionFilter = '';
  statusFilter = '';
  sortBy = 'timestamp';
  sortOrder = 'desc';
  isLoading = false;
  errorMessage = '';
  expandedRows: Set<string> = new Set();

  readonly actions = LOG_ACTIONS;
  readonly statuses = LOG_STATUSES;
  readonly pageSizeOptions = [5, 10, 25, 50];

  private readonly destroy$ = new Subject<void>();

  constructor(private readonly logService: LogService) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const params: LogQueryParams = {
      page: this.page,
      pageSize: this.pageSize,
      sortBy: this.sortBy,
      sortOrder: this.sortOrder
    };

    if (this.userIdFilter.trim()) {
      params.userId = this.userIdFilter.trim();
    }
    if (this.actionFilter) {
      params.action = this.actionFilter;
    }
    if (this.statusFilter) {
      params.status = this.statusFilter;
    }

    this.logService
      .getLogs(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.logs = response.items ?? [];
          this.total = response.total;
          this.isLoading = false;
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading = false;
          this.logs = [];
          this.total = 0;
          this.errorMessage =
            err.status === 0
              ? 'Unable to connect to the server. Please try again.'
              : 'Failed to load audit logs. Please try again.';
        }
      });
  }

  onFilter(): void {
    this.page = 1;
    this.loadLogs();
  }

  onPageChange(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) {
      return;
    }
    this.page = newPage;
    this.loadLogs();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.loadLogs();
  }

  onSort(column: string): void {
    if (this.sortBy === column) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortOrder = 'asc';
    }
    this.page = 1;
    this.loadLogs();
  }

  onRetry(): void {
    this.loadLogs();
  }

  toggleDetails(logId: string): void {
    if (this.expandedRows.has(logId)) {
      this.expandedRows.delete(logId);
    } else {
      this.expandedRows.add(logId);
    }
  }

  isExpanded(logId: string): boolean {
    return this.expandedRows.has(logId);
  }

  shouldTruncate(details: string): boolean {
    return !!details && details.length > 50;
  }

  getDisplayDetails(log: LogEntry): string {
    if (!log.details) {
      return '—';
    }
    if (this.isExpanded(log.id) || log.details.length <= 50) {
      return log.details;
    }
    return log.details.substring(0, 50) + '...';
  }

  getActionLabel(action: string): string {
    return ACTION_LABELS[action] ?? action;
  }

  getSortIcon(column: string): string {
    if (this.sortBy !== column) {
      return '↕';
    }
    return this.sortOrder === 'asc' ? '↑' : '↓';
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get showingFrom(): number {
    if (this.total === 0) {
      return 0;
    }
    return (this.page - 1) * this.pageSize + 1;
  }

  get showingTo(): number {
    return Math.min(this.page * this.pageSize, this.total);
  }

  get pages(): number[] {
    const totalPages = this.totalPages;
    const current = this.page;
    const delta = 2;
    const range: number[] = [];

    for (
      let i = Math.max(1, current - delta);
      i <= Math.min(totalPages, current + delta);
      i++
    ) {
      range.push(i);
    }

    return range;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
