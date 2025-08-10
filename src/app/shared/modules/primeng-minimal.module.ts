/**
 * Minimal PrimeNG Module
 * 
 * Contains only the most essential PrimeNG components to reduce bundle size.
 * Heavy components like Drawer, ColorPicker, etc. are loaded dynamically.
 */
import { NgModule } from '@angular/core';

// Only the most essential PrimeNG components
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Avatar } from 'primeng/avatar';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Tooltip } from 'primeng/tooltip';

/**
 * Essential PrimeNG components that are used frequently
 * These are included in the main bundle for immediate availability
 */
const ESSENTIAL_COMPONENTS = [
  ButtonDirective,    // Used in all components
  InputText,          // Used in forms
  Password,           // Used in login
  Avatar,             // Used in user display
  ProgressSpinner,    // Used in loading states
  Tooltip             // Used for help text
] as const;

@NgModule({
  imports: [...ESSENTIAL_COMPONENTS],
  exports: [...ESSENTIAL_COMPONENTS]
})
export class PrimeNGMinimalModule {}

/**
 * Type helper for essential components
 */
export type EssentialPrimeNGComponent = typeof ESSENTIAL_COMPONENTS[number];

/**
 * Get list of essential components (for documentation)
 */
export function getEssentialComponents(): readonly unknown[] {
  return ESSENTIAL_COMPONENTS;
}