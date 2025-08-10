/**
 * Shared PrimeNG Module
 * 
 * Centralizes commonly used PrimeNG components to reduce bundle duplication.
 * Only imports components that are used across multiple features.
 * 
 * Note: This is a traditional NgModule for shared components.
 * Individual standalone components should still import directly
 * for better tree-shaking, but this helps with commonly used components.
 */
import { NgModule } from '@angular/core';

// Only import the most commonly used PrimeNG components
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Avatar } from 'primeng/avatar';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Tooltip } from 'primeng/tooltip';

/**
 * Common PrimeNG components used across the application
 */
const COMMON_PRIMENG_COMPONENTS = [
  ButtonDirective,
  InputText,
  Password,
  Avatar,
  ProgressSpinner,
  Tooltip
] as const;

/**
 * Shared PrimeNG Module
 * 
 * Use this module sparingly - only for components that are used
 * in many places. For components used in just a few places,
 * import directly in the component for better tree-shaking.
 */
@NgModule({
  imports: [...COMMON_PRIMENG_COMPONENTS],
  exports: [...COMMON_PRIMENG_COMPONENTS]
})
export class PrimeNGSharedModule {}

/**
 * Utility function to get all exported components
 * Useful for documentation and debugging
 */
export function getPrimeNGSharedComponents(): readonly unknown[] {
  return COMMON_PRIMENG_COMPONENTS;
}

/**
 * Type helper for PrimeNG components
 */
export type PrimeNGComponent = typeof COMMON_PRIMENG_COMPONENTS[number];