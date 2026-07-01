import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  adminOnly: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Output() closeSidebar = new EventEmitter<void>();

  navItems: NavItem[] = [
    { label: 'Users', route: '/users', icon: 'users', adminOnly: true },
    { label: 'Logs', route: '/logs', icon: 'clipboard-list', adminOnly: true },
    { label: 'Profile', route: '/profile', icon: 'user-circle', adminOnly: false }
  ];

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  get isAdmin(): boolean {
    return this.authService.getRole() === 'Admin';
  }

  get filteredItems(): NavItem[] {
    return this.navItems.filter(
      (item) => !item.adminOnly || this.isAdmin
    );
  }

  navigate(route: string): void {
    if (window.innerWidth < 769) {
      this.closeSidebar.emit();
    }
    this.router.navigate([route]);
  }
}
