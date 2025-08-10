import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonDirective } from 'primeng/button';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ButtonDirective],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent {
  readonly stats = [
    { label: 'Total Users', value: '2,543', icon: 'pi pi-users', color: '#3B82F6' },
    { label: 'Revenue', value: '$52,847', icon: 'pi pi-dollar', color: '#10B981' },
    { label: 'Orders', value: '1,429', icon: 'pi pi-shopping-cart', color: '#F59E0B' },
    { label: 'Growth', value: '+12.5%', icon: 'pi pi-chart-line', color: '#8B5CF6' }
  ];

  readonly recentActivity = [
    { action: 'New user registered', user: 'John Doe', time: '2 minutes ago' },
    { action: 'Order completed', user: 'Jane Smith', time: '15 minutes ago' },
    { action: 'Payment received', user: 'Bob Johnson', time: '1 hour ago' },
    { action: 'Profile updated', user: 'Alice Brown', time: '3 hours ago' }
  ];
}