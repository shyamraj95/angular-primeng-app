import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

// Define route data for preloading strategy
interface RouteData {
  preload?: boolean;
  priority?: 'low' | 'medium' | 'high';
  delay?: number;
}

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent),
    canActivate: [guestGuard],
    data: { preload: false } as RouteData
  },
  {
    path: '',
    loadComponent: () => import('./layout/components/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [authGuard],
    data: { preload: true, priority: 'high' } as RouteData,
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        data: { preload: true, priority: 'high' } as RouteData
      },
      {
        path: 'analytics',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        data: { preload: true, priority: 'medium', delay: 3000 } as RouteData
      },
      {
        path: 'projects',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        data: { preload: true, priority: 'medium', delay: 4000 } as RouteData
      },
      {
        path: 'tasks',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        data: { preload: true, priority: 'medium', delay: 5000 } as RouteData
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        data: { preload: true, priority: 'low' } as RouteData
      }
    ]
  },
  {
    path: 'unauthorized',
    loadComponent: () => import('./shared/components/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent),
    data: { preload: false } as RouteData
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
