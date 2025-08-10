import { Component, computed, inject, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { Avatar } from 'primeng/avatar';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Tooltip } from 'primeng/tooltip';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { SettingsPanelMinimalComponent } from '../../../shared/components/settings-panel/settings-panel-minimal.component';
import { ThemeService } from '../../../core/services/theme.service';
import { LoadingService } from '../../../core/services/loading.service';
import { AuthStore } from '../../../core/services/auth.store';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule, 
    RouterOutlet, 
    ButtonDirective,
    Avatar,
    ProgressSpinner,
    Tooltip,
    SidebarComponent,
    SettingsPanelMinimalComponent
  ],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MainLayoutComponent {
  private readonly themeService = inject(ThemeService);
  private readonly loadingService = inject(LoadingService);
  private readonly authStore = inject(AuthStore);

  @ViewChild(SettingsPanelMinimalComponent) settingsPanel!: SettingsPanelMinimalComponent;

  readonly sidebarCollapsed = computed(() => this.themeService.settings().sidebarCollapsed);
  readonly loading = computed(() => this.loadingService.loading());
  readonly user = computed(() => this.authStore.user());

  openSettings(): void {
    this.settingsPanel.show();
  }

  logout(): void {
    this.authStore.logout();
  }
}