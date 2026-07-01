import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pagination.component.html',
  styleUrls: ['./pagination.component.css']
})
export class PaginationComponent implements OnChanges {
  @Input() currentPage = 1;
  @Input() pageSize = 10;
  @Input() totalItems = 0;

  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  totalPages = 0;
  startItem = 0;
  endItem = 0;
  pages: (number | string)[] = [];

  readonly pageSizeOptions = [10, 25, 50];

  ngOnChanges(_changes: SimpleChanges): void {
    this.computePagination();
  }

  goToPage(page: number | string): void {
    if (typeof page === 'string') {
      return;
    }
    if (page < 1 || page > this.totalPages || page === this.currentPage) {
      return;
    }
    this.pageChange.emit(page);
  }

  changePageSize(size: number): void {
    this.pageSizeChange.emit(size);
  }

  private computePagination(): void {
    this.totalPages = this.pageSize > 0
      ? Math.ceil(this.totalItems / this.pageSize)
      : 0;

    if (this.totalItems === 0) {
      this.startItem = 0;
      this.endItem = 0;
    } else {
      this.startItem = (this.currentPage - 1) * this.pageSize + 1;
      this.endItem = Math.min(this.currentPage * this.pageSize, this.totalItems);
    }

    this.pages = this.buildPageNumbers();
  }

  private buildPageNumbers(): (number | string)[] {
    if (this.totalPages <= 7) {
      return Array.from({ length: this.totalPages }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [];
    const current = this.currentPage;

    // Always show first page
    pages.push(1);

    if (current <= 3) {
      // Near the start: 1 2 3 4 5 ... last
      pages.push(2, 3, 4, 5);
      pages.push('...');
    } else if (current >= this.totalPages - 2) {
      // Near the end: 1 ... n-4 n-3 n-2 n-1 n
      pages.push('...');
      for (let i = this.totalPages - 4; i < this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Middle: 1 ... c-1 c c+1 ... last
      pages.push('...');
      pages.push(current - 1, current, current + 1);
      pages.push('...');
    }

    // Always show last page
    pages.push(this.totalPages);

    return pages;
  }
}
