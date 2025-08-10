import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { Avatar } from 'primeng/avatar';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthStore } from '../../../core/services/auth.store';

interface MenuItem {
  label: string;
  icon: string;
  route?: string;
  command?: () => void;
  separator?: boolean;
  items?: MenuItem[];
  badge?: string;
  visible?: () => boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonDirective, Avatar],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  private readonly themeService = inject(ThemeService);
  readonly authStore = inject(AuthStore);

  readonly collapsed = computed(() => this.themeService.settings().sidebarCollapsed);
  readonly user = computed(() => this.authStore.user());

  readonly menuItems = computed<MenuItem[]>(() => [
    {
      label: 'Dashboard',
      icon: 'pi pi-home',
      route: '/dashboard'
    },
    {
      label: 'Analytics',
      icon: 'pi pi-chart-line',
      route: '/analytics',
      badge: 'NEW'
    },
    {
      label: 'Projects',
      icon: 'pi pi-folder',
      route: '/projects'
    },
    {
      label: 'Tasks',
      icon: 'pi pi-check-square',
      route: '/tasks',
      badge: '12'
    },
    {
      separator: true,
      label: '',
      icon: ''
    },
    {
      label: 'Team',
      icon: 'pi pi-users',
      items: [
        { label: 'Members', icon: 'pi pi-user', route: '/team/members' },
        { label: 'Roles', icon: 'pi pi-key', route: '/team/roles' },
        { label: 'Permissions', icon: 'pi pi-lock', route: '/team/permissions' }
      ]
    },
    {
      label: 'Reports',
      icon: 'pi pi-file-pdf',
      route: '/reports'
    },
    {
      label: 'Settings',
      icon: 'pi pi-cog',
      route: '/settings'
    },
    {
      separator: true,
      label: '',
      icon: ''
    },
    {
      label: 'Admin Panel',
      icon: 'pi pi-shield',
      route: '/admin',
      visible: () => this.authStore.isAdmin()
    }
  ]);

  toggleSidebar(): void {
    this.themeService.toggleSidebar();
  }

  onMenuItemClick(item: MenuItem): void {
    if (item.command) {
      item.command();
    }
  }

  isMenuItemVisible(item: MenuItem): boolean {
    return item.visible ? item.visible() : true;
  }
}