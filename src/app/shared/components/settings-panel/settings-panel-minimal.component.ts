/**
 * Minimal Settings Panel Component
 * 
 * A lightweight settings panel that doesn't import heavy PrimeNG components.
 * Uses native HTML elements and minimal PrimeNG components to reduce bundle size.
 */
import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { ThemeService, ThemeSettings } from '../../../core/services/theme.service';
import { AuthStore } from '../../../core/services/auth.store';

@Component({
  selector: 'app-settings-panel-minimal',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="settings-overlay" [class.visible]="visible()" (click)="hide()">
      <div class="settings-panel" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="settings-header">
          <h3>Settings</h3>
          <button
            pButton
            type="button"
            icon="pi pi-times"
            class="p-button-text p-button-rounded p-button-sm"
            (click)="hide()">
          </button>
        </div>

        <!-- Content -->
        <div class="settings-content">
          <!-- Theme Selection -->
          <div class="setting-group">
            <label>Theme</label>
            <div class="theme-options">
              @for (option of themeOptions; track option.value) {
                <button
                  type="button"
                  class="theme-option"
                  [class.active]="localSettings().mode === option.value"
                  (click)="updateLocalSetting('mode', option.value)">
                  <i [class]="getThemeIcon(option.value)"></i>
                  {{ option.label }}
                </button>
              }
            </div>
          </div>

          <!-- Density Selection -->
          <div class="setting-group">
            <label>Density</label>
            <select 
              class="density-select"
              [ngModel]="localSettings().density"
              (ngModelChange)="updateLocalSetting('density', $event)">
              @for (option of densityOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </div>

          <!-- Font Size -->
          <div class="setting-group">
            <label>Font Size</label>
            <div class="font-size-slider">
              <input
                type="range"
                min="0"
                max="2"
                step="1"
                [value]="getFontSizeValue(localSettings().fontSize)"
                (input)="updateFontSize($event)"
                class="slider">
              <div class="slider-labels">
                <span>Small</span>
                <span>Medium</span>
                <span>Large</span>
              </div>
            </div>
          </div>

          <!-- Primary Color -->
          <div class="setting-group">
            <label>Primary Color</label>
            <div class="color-presets">
              @for (color of presetColors; track color) {
                <button
                  type="button"
                  class="color-preset"
                  [style.background-color]="color"
                  [class.active]="localSettings().primaryColor === color"
                  (click)="selectPresetColor(color)">
                </button>
              }
            </div>
            <input
              type="color"
              class="color-picker"
              [ngModel]="localSettings().primaryColor"
              (ngModelChange)="updateLocalSetting('primaryColor', $event)">
          </div>

          <!-- Sidebar Collapsed -->
          <div class="setting-group">
            <label class="checkbox-label">
              <input
                type="checkbox"
                [ngModel]="localSettings().sidebarCollapsed"
                (ngModelChange)="updateLocalSetting('sidebarCollapsed', $event)">
              <span class="checkmark"></span>
              Collapse Sidebar
            </label>
          </div>

          <!-- Animations -->
          <div class="setting-group">
            <label class="checkbox-label">
              <input
                type="checkbox"
                [ngModel]="localSettings().animations"
                (ngModelChange)="updateLocalSetting('animations', $event)">
              <span class="checkmark"></span>
              Enable Animations
            </label>
          </div>
        </div>

        <!-- Footer -->
        <div class="settings-footer">
          <button
            pButton
            type="button"
            label="Reset"
            class="p-button-outlined p-button-sm"
            (click)="reset()"
            [disabled]="saving()">
          </button>
          <button
            pButton
            type="button"
            label="Apply Live"
            class="p-button-secondary p-button-sm"
            (click)="applyLive()"
            [disabled]="saving()">
          </button>
          <button
            pButton
            type="button"
            label="Save"
            icon="pi pi-check"
            class="p-button-sm"
            [loading]="saving()"
            (click)="save()">
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      opacity: 0;
      visibility: hidden;
      transition: all 0.3s ease;
    }

    .settings-overlay.visible {
      opacity: 1;
      visibility: visible;
    }

    .settings-panel {
      background: var(--surface-card);
      border-radius: var(--border-radius);
      box-shadow: var(--shadow-3);
      width: 90vw;
      max-width: 500px;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
      transform: translateY(-20px);
      transition: transform 0.3s ease;
    }

    .settings-overlay.visible .settings-panel {
      transform: translateY(0);
    }

    .settings-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1.5rem;
      border-bottom: 1px solid var(--surface-border);
    }

    .settings-header h3 {
      margin: 0;
      color: var(--text-color);
    }

    .settings-content {
      flex: 1;
      padding: 1.5rem;
      overflow-y: auto;
    }

    .setting-group {
      margin-bottom: 2rem;
    }

    .setting-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 600;
      color: var(--text-color);
    }

    .theme-options {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
    }

    .theme-option {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      padding: 1rem;
      border: 2px solid var(--surface-border);
      border-radius: var(--border-radius);
      background: var(--surface-ground);
      color: var(--text-color);
      cursor: pointer;
      transition: all 0.2s;
    }

    .theme-option:hover {
      border-color: var(--primary-color);
    }

    .theme-option.active {
      border-color: var(--primary-color);
      background: rgba(var(--primary-color-rgb), 0.1);
    }

    .density-select {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid var(--surface-border);
      border-radius: var(--border-radius);
      background: var(--surface-ground);
      color: var(--text-color);
    }

    .font-size-slider {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .slider {
      width: 100%;
      -webkit-appearance: none;
      height: 6px;
      border-radius: 3px;
      background: var(--surface-border);
      outline: none;
    }

    .slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--primary-color);
      cursor: pointer;
    }

    .slider-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.875rem;
      color: var(--text-color-secondary);
    }

    .color-presets {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .color-preset {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 3px solid transparent;
      cursor: pointer;
      transition: all 0.2s;
    }

    .color-preset:hover,
    .color-preset.active {
      border-color: var(--text-color);
      transform: scale(1.1);
    }

    .color-picker {
      width: 100%;
      height: 50px;
      border: 1px solid var(--surface-border);
      border-radius: var(--border-radius);
      cursor: pointer;
    }

    .checkbox-label {
      display: flex !important;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;
      margin-bottom: 0 !important;
    }

    .checkbox-label input[type="checkbox"] {
      width: 20px;
      height: 20px;
    }

    .settings-footer {
      display: flex;
      gap: 1rem;
      justify-content: flex-end;
      padding: 1.5rem;
      border-top: 1px solid var(--surface-border);
    }

    @media (max-width: 600px) {
      .settings-panel {
        width: 95vw;
        height: 90vh;
      }

      .theme-options {
        grid-template-columns: 1fr;
      }

      .color-presets {
        grid-template-columns: repeat(4, 1fr);
      }

      .settings-footer {
        flex-direction: column;
      }
    }
  `]
})
export class SettingsPanelMinimalComponent {
  private readonly themeService = inject(ThemeService);
  private readonly authStore = inject(AuthStore);

  readonly visible = signal(false);
  readonly saving = signal(false);
  
  readonly currentSettings = computed(() => this.themeService.settings());
  readonly localSettings = signal<ThemeSettings>({ ...this.currentSettings() });

  readonly themeOptions = [
    { label: 'Light', value: 'light' as const },
    { label: 'Dark', value: 'dark' as const },
    { label: 'Auto', value: 'auto' as const }
  ];

  readonly densityOptions = [
    { label: 'Compact', value: 'compact' as const },
    { label: 'Comfortable', value: 'comfortable' as const },
    { label: 'Spacious', value: 'spacious' as const }
  ];

  readonly presetColors = [
    '#3B82F6', '#8B5CF6', '#10B981', '#F59E0B',
    '#EF4444', '#EC4899', '#6366F1', '#14B8A6'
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

  getThemeIcon(theme: string): string {
    switch (theme) {
      case 'light': return 'pi pi-sun';
      case 'dark': return 'pi pi-moon';
      case 'auto': return 'pi pi-desktop';
      default: return 'pi pi-cog';
    }
  }

  getFontSizeValue(fontSize: 'small' | 'medium' | 'large'): number {
    switch (fontSize) {
      case 'small': return 0;
      case 'medium': return 1;
      case 'large': return 2;
      default: return 1;
    }
  }

  updateFontSize(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = parseInt(target.value);
    const fontSize: 'small' | 'medium' | 'large' = 
      value === 0 ? 'small' : value === 2 ? 'large' : 'medium';
    this.updateLocalSetting('fontSize', fontSize);
  }
}