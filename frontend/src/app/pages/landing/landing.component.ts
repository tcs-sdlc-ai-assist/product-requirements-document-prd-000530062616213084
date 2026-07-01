import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.css']
})
export class LandingComponent {
  features = [
    {
      title: 'User Management',
      description: 'Create, update, and manage user accounts with full CRUD operations and role assignments.',
      icon: 'users'
    },
    {
      title: 'Audit Logging',
      description: 'Track every action with detailed audit logs for compliance and accountability.',
      icon: 'log'
    },
    {
      title: 'Role-Based Access',
      description: 'Fine-grained access control with Admin and User roles to protect sensitive operations.',
      icon: 'shield'
    },
    {
      title: 'Profile Management',
      description: 'Users can view and update their own profile information securely.',
      icon: 'profile'
    }
  ];
}
