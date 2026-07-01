import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing.component').then(
        (m) => m.LandingComponent
      )
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'users',
    loadComponent: () =>
      import('./layout/layout.component').then(
        (m) => m.LayoutComponent
      ),
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/users/user-list/user-list.component').then(
            (m) => m.UserListComponent
          )
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/users/user-form/user-form.component').then(
            (m) => m.UserFormComponent
          )
      },
      {
        path: ':id/edit',
        loadComponent: () =>
          import('./pages/users/user-form/user-form.component').then(
            (m) => m.UserFormComponent
          )
      }
    ]
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./layout/layout.component').then(
        (m) => m.LayoutComponent
      ),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/profile/profile.component').then(
            (m) => m.ProfileComponent
          )
      }
    ]
  },
  {
    path: 'logs',
    loadComponent: () =>
      import('./layout/layout.component').then(
        (m) => m.LayoutComponent
      ),
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/logs/log-list/log-list.component').then(
            (m) => m.LogListComponent
          )
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
