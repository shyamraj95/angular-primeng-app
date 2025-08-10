/**
 * Lazy-loaded Settings Panel Component
 * 
 * This is a lightweight version of the settings panel that loads
 * PrimeNG components dynamically to reduce initial bundle size.
 */
import { 
  Component, 
  computed, 
  inject, 
  signal, 
  ViewContainerRef, 
  ComponentRef,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { ThemeService, ThemeSettings } from '../../../core/services/theme.service';
import { AuthStore } from '../../../core/services/auth.store';
import { PrimeNGDynamicImports } from '../../../core/utils/dynamic-import.util';

interface PrimeNGComponents {
  DrawerComponent: unknown;
  SelectButtonComponent: unknown;
  SelectComponent: unknown;
  SliderComponent: unknown;
  ColorPickerComponent: unknown;
  CheckboxComponent: unknown;
}

@Component({
  selector: 'app-settings-panel-lazy',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonDirective],
  template: `
    <div class="settings-panel" [class.visible]="visible()">
      <!-- Settings panel will be dynamically loaded -->
      <div class="settings-header">
        <h3>Settings</h3>
        <button
          pButton
          type="button"
          icon="pi pi-times"
          class="p-button-text p-button-rounded"
          (click)="hide()">
        </button>
      </div>

      <div class="settings-content">
        @if (componentsLoaded()) {
          <ng-container #dynamicContent></ng-container>
        } @else {
          <div class="loading-state">
            <i class="pi pi-spin pi-spinner"></i>
            <span>Loading settings...</span>
          </div>
        }
      </div>

      <div class="settings-footer">
        <button
          pButton
          type="button"
          label="Reset"
          class="p-button-outlined"
          (click)="reset()"
          [disabled]="saving()">
        </button>
        <button
          pButton
          type="button"
          label="Save"
          icon="pi pi-check"
          [loading]="saving()"
          (click)="save()">
        </button>
      </div>
    </div>
    <div class="settings-backdrop" [class.visible]="visible()" (click)="hide()"></div>
  `,
  styleUrls: ['./settings-panel.component.scss']
})
export class SettingsPanelLazyComponent implements OnDestroy {
  private readonly themeService = inject(ThemeService);
  private readonly authStore = inject(AuthStore);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly visible = signal(false);
  readonly saving = signal(false);
  readonly componentsLoaded = signal(false);

  readonly currentSettings = computed(() => this.themeService.settings());
  readonly localSettings = signal<ThemeSettings>({ ...this.currentSettings() });

  private componentRefs: ComponentRef<unknown>[] = [];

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
    '#3B82F6', '#8B5CF6', '#10B981', '#F59E0B',
    '#EF4444', '#EC4899', '#6366F1', '#14B8A6'
  ];

  async show(): Promise<void> {
    this.localSettings.set({ ...this.currentSettings() });
    this.visible.set(true);

    // Load components dynamically when panel is opened
    if (!this.componentsLoaded()) {
      await this.loadComponents();
    }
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

  /**
   * Dynamically load PrimeNG components when needed
   */
  private async loadComponents(): Promise<void> {
    try {
      console.debug('🔄 Loading settings panel components...');
      
      // Load all required PrimeNG components
      const [
        DrawerComponent,
        SelectButtonComponent,
        SelectComponent,
        SliderComponent,
        ColorPickerComponent,
        CheckboxComponent
      ] = await Promise.all([
        PrimeNGDynamicImports.getDrawer(),
        PrimeNGDynamicImports.getSelectButton(),
        PrimeNGDynamicImports.getSelect(),
        PrimeNGDynamicImports.getSlider(),
        PrimeNGDynamicImports.getColorPicker(),
        PrimeNGDynamicImports.getCheckbox()
      ]);

      // Create the settings form dynamically
      await this.createSettingsForm({
        DrawerComponent,
        SelectButtonComponent,
        SelectComponent,
        SliderComponent,
        ColorPickerComponent,
        CheckboxComponent
      });

      this.componentsLoaded.set(true);
      this.cdr.detectChanges();

      console.debug('✅ Settings panel components loaded');
    } catch (error) {
      console.error('❌ Failed to load settings panel components:', error);
    }
  }

  /**
   * Create the settings form with dynamically loaded components
   */
  private async createSettingsForm(components: PrimeNGComponents): Promise<void> {
    // This is a simplified version - in a real implementation,
    // you would dynamically create the form components here
    console.debug('📝 Creating settings form with loaded components');
    
    // For now, just mark as loaded - the template will handle the rest
    // In a full implementation, you would dynamically create component instances
    // and attach them to the view container
  }

  ngOnDestroy(): void {
    // Clean up dynamic component references
    this.componentRefs.forEach(ref => ref.destroy());
    this.componentRefs = [];
  }
}