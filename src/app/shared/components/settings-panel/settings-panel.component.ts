import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// Import only specific PrimeNG components used in this component
import { Drawer } from 'primeng/drawer';
import { ButtonDirective } from 'primeng/button';
import { SelectButton } from 'primeng/selectbutton';
import { Select } from 'primeng/select';
import { Slider } from 'primeng/slider';
import { ColorPicker } from 'primeng/colorpicker';
import { Checkbox } from 'primeng/checkbox';
import { ThemeService, ThemeSettings } from '../../../core/services/theme.service';
import { AuthStore } from '../../../core/services/auth.store';

@Component({
  selector: 'app-settings-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, Drawer, ButtonDirective, SelectButton, Select, Slider, ColorPicker, Checkbox],
  templateUrl: './settings-panel.component.html',
  styleUrls: ['./settings-panel.component.scss']
})
export class SettingsPanelComponent {
  private readonly themeService = inject(ThemeService);
  private readonly authStore = inject(AuthStore);

  readonly visible = signal(false);
  readonly saving = signal(false);
  
  readonly currentSettings = computed(() => this.themeService.settings());
  readonly localSettings = signal<ThemeSettings>({ ...this.currentSettings() });

  readonly themeOptions = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'Auto', value: 'auto' }
  ];

  readonly densityOptions = [
    { label: 'Compact', value: 'compact' },
    { label: 'Comfortable', value: 'comfortable' },
    { label: 'Spacious', value: 'spacious' }
  ];

  readonly fontSizeOptions = [
    { label: 'Small', value: 'small' },
    { label: 'Medium', value: 'medium' },
    { label: 'Large', value: 'large' }
  ];

  readonly layoutOptions = [
    { label: 'Vertical', value: 'vertical' },
    { label: 'Horizontal', value: 'horizontal' }
  ];

  readonly presetColors = [
    '#3B82F6', // Blue
    '#8B5CF6', // Purple  
    '#10B981', // Emerald
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#EC4899', // Pink
    '#6366F1', // Indigo
    '#14B8A6'  // Teal
  ];

  show(): void {
    this.localSettings.set({ ...this.currentSettings() });
    this.visible.set(true);
  }

  hide(): void {
    this.visible.set(false);
  }

  applyLive(): void {
    this.themeService.updateSettings(this.localSettings());
  }

  async save(): Promise<void> {
    this.saving.set(true);
    try {
      this.themeService.updateSettings(this.localSettings());
      
      const userSettings = {
        theme: this.localSettings().mode,
        sidebarCollapsed: this.localSettings().sidebarCollapsed,
        density: this.localSettings().density,
        primaryColor: this.localSettings().primaryColor,
        darkMode: this.localSettings().mode === 'dark'
      };

      await this.authStore.updateUserSettings(userSettings);
      this.hide();
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      this.saving.set(false);
    }
  }

  reset(): void {
    this.themeService.resetToDefaults();
    this.localSettings.set({ ...this.currentSettings() });
  }

  updateLocalSetting<K extends keyof ThemeSettings>(
    key: K, 
    value: ThemeSettings[K]
  ): void {
    this.localSettings.update(settings => ({ ...settings, [key]: value }));
  }

  selectPresetColor(color: string): void {
    this.updateLocalSetting('primaryColor', color);
    this.applyLive();
  }
}