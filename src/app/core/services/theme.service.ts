/**
 * Theme Service
 * 
 * Manages application theming with reactive signal-based state management.
 * Features:
 * - Dynamic CSS custom properties
 * - Dark/light theme switching
 * - Density controls (compact/comfortable/spacious)
 * - User preference persistence
 * - System theme detection
 * - Real-time theme updates
 */
import { Injectable, signal, computed, effect, DOCUMENT, inject } from '@angular/core';

// Theme configuration types
export type ThemeMode = 'light' | 'dark' | 'auto';
export type ThemeDensity = 'comfortable' | 'compact' | 'spacious';
export type ThemeLayout = 'horizontal' | 'vertical';

/**
 * Complete theme configuration interface
 */
export interface ThemeSettings {
  mode: ThemeMode;
  primaryColor: string;
  sidebarCollapsed: boolean;
  density: ThemeDensity;
  layout: ThemeLayout;
  borderRadius: number;
  fontSize: 'small' | 'medium' | 'large';
  animations: boolean;
}

/**
 * Theme Service Implementation
 * 
 * Provides reactive theme management with automatic CSS variable updates
 * and persistent user preferences.
 */
@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  // Inject document for DOM manipulation
  private readonly document = inject(DOCUMENT);
  
  // Default theme configuration
  private readonly defaultSettings: ThemeSettings = {
    mode: 'light',
    primaryColor: '#3B82F6', // Blue
    sidebarCollapsed: false,
    density: 'comfortable',
    layout: 'vertical',
    borderRadius: 6,
    fontSize: 'medium',
    animations: true
  };

  // Internal settings signal with persistence
  private readonly _settings = signal<ThemeSettings>(
    this.loadSettingsFromStorage() || this.defaultSettings
  );

  // Public readonly settings for components
  readonly settings = this._settings.asReadonly();

  // Computed dark mode state with system preference detection
  readonly isDarkMode = computed(() => {
    const mode = this._settings().mode;
    if (mode === 'auto') {
      return window?.matchMedia('(prefers-color-scheme: dark)').matches ?? false;
    }
    return mode === 'dark';
  });

  // Computed CSS custom properties based on current theme
  readonly cssVariables = computed(() => {
    const settings = this._settings();
    const isDark = this.isDarkMode();
    
    return {
      '--primary-color': settings.primaryColor,
      '--primary-color-rgb': this.hexToRgb(settings.primaryColor),
      '--border-radius': `${settings.borderRadius}px`,
      '--font-size': this.getFontSizeValue(settings.fontSize),
      '--sidebar-width': settings.sidebarCollapsed ? '60px' : '280px',
      '--density': this.getDensityValue(settings.density),
      '--surface-ground': isDark ? '#121212' : '#ffffff',
      '--surface-section': isDark ? '#1e1e1e' : '#f8f9fa',
      '--surface-card': isDark ? '#1e1e1e' : '#ffffff',
      '--text-color': isDark ? '#ffffff' : '#495057',
      '--text-color-secondary': isDark ? '#a1a1aa' : '#6c757d',
      '--surface-border': isDark ? '#3f3f46' : '#dee2e6'
    };
  });

  constructor() {
    // Reactive effect to update DOM when settings change
    effect(() => {
      this.applyCssVariables();
      this.applyBodyClasses();
      this.saveSettingsToStorage();
    });

    // Listen for system theme changes
    this.setupMediaQueryListener();
  }

  /**
   * Update theme settings with partial configuration
   * @param updates Partial theme settings to merge
   */
  updateSettings(updates: Partial<ThemeSettings>): void {
    this._settings.update(current => ({ ...current, ...updates }));
  }

  /**
   * Toggle sidebar collapsed state
   */
  toggleSidebar(): void {
    this._settings.update(settings => ({
      ...settings,
      sidebarCollapsed: !settings.sidebarCollapsed
    }));
  }

  /**
   * Toggle between light and dark themes
   */
  toggleTheme(): void {
    this._settings.update(settings => ({
      ...settings,
      mode: settings.mode === 'dark' ? 'light' : 'dark'
    }));
  }

  /**
   * Set primary theme color
   * @param color Hex color string
   */
  setPrimaryColor(color: string): void {
    this._settings.update(settings => ({ ...settings, primaryColor: color }));
  }

  /**
   * Set UI density level
   * @param density Density level (compact/comfortable/spacious)
   */
  setDensity(density: ThemeDensity): void {
    this._settings.update(settings => ({ ...settings, density }));
  }

  /**
   * Reset all theme settings to defaults
   */
  resetToDefaults(): void {
    this._settings.set(this.defaultSettings);
  }

  /**
   * Apply computed CSS variables to document root
   */
  private applyCssVariables(): void {
    const root = this.document.documentElement;
    const variables = this.cssVariables();
    
    Object.entries(variables).forEach(([property, value]) => {
      root.style.setProperty(property, value);
    });
  }

  /**
   * Apply theme-related CSS classes to body element
   */
  private applyBodyClasses(): void {
    const body = this.document.body;
    const settings = this._settings();
    
    body.classList.remove('theme-light', 'theme-dark', 'density-comfortable', 'density-compact', 'density-spacious');
    
    body.classList.add(`theme-${this.isDarkMode() ? 'dark' : 'light'}`);
    body.classList.add(`density-${settings.density}`);
    
    if (settings.sidebarCollapsed) {
      body.classList.add('sidebar-collapsed');
    } else {
      body.classList.remove('sidebar-collapsed');
    }

    if (!settings.animations) {
      body.classList.add('no-animations');
    } else {
      body.classList.remove('no-animations');
    }
  }

  /**
   * Set up listener for system theme preference changes
   */
  private setupMediaQueryListener(): void {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', () => {
        if (this._settings().mode === 'auto') {
          this.applyCssVariables();
          this.applyBodyClasses();
        }
      });
    }
  }

  /**
   * Persist current theme settings to localStorage
   */
  private saveSettingsToStorage(): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme-settings', JSON.stringify(this._settings()));
    }
  }

  /**
   * Load theme settings from localStorage
   * @returns Parsed settings or null if not found/invalid
   */
  private loadSettingsFromStorage(): ThemeSettings | null {
    if (typeof window === 'undefined') return null;
    
    try {
      const stored = localStorage.getItem('theme-settings');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  /**
   * Convert hex color to RGB values for CSS custom properties
   * @param hex Hex color string
   * @returns RGB values as comma-separated string
   */
  private hexToRgb(hex: string): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result 
      ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
      : '59, 130, 246';
  }

  /**
   * Get CSS font-size value for given size setting
   * @param size Font size setting
   * @returns CSS font-size value
   */
  private getFontSizeValue(size: 'small' | 'medium' | 'large'): string {
    switch (size) {
      case 'small': return '13px';
      case 'large': return '15px';
      default: return '14px';
    }
  }

  /**
   * Get CSS spacing value for given density setting
   * @param density UI density setting
   * @returns CSS spacing value
   */
  private getDensityValue(density: ThemeDensity): string {
    switch (density) {
      case 'compact': return '0.5rem';
      case 'spacious': return '1.5rem';
      default: return '1rem';
    }
  }
}