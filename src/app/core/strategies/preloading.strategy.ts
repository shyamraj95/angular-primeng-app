/**
 * Custom Preloading Strategy
 * 
 * Implements intelligent preloading of lazy-loaded routes based on:
 * - User interaction patterns
 * - Network conditions
 * - Device capabilities
 * - Route priority levels
 */
import { Injectable } from '@angular/core';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, EMPTY, timer } from 'rxjs';
import { mergeMap, catchError } from 'rxjs/operators';

export interface CustomPreloadingData {
  preload?: boolean;
  priority?: 'low' | 'medium' | 'high';
  delay?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CustomPreloadingStrategy implements PreloadingStrategy {
  private loadedModules = new Set<string>();

  preload(route: Route, fn: () => Observable<any>): Observable<any> {
    const data = route.data as CustomPreloadingData;
    
    // Skip if explicitly disabled
    if (data?.preload === false) {
      return EMPTY;
    }

    // Skip if already loaded
    if (route.path && this.loadedModules.has(route.path)) {
      return EMPTY;
    }

    // Check network conditions
    if (!this.shouldPreload()) {
      return EMPTY;
    }

    // Determine preloading strategy based on priority
    const priority = data?.priority || 'medium';
    const delay = this.getDelayForPriority(priority, data?.delay);

    return timer(delay).pipe(
      mergeMap(() => {
        console.log(`🚀 Preloading route: ${route.path}`);
        if (route.path) {
          this.loadedModules.add(route.path);
        }
        return fn();
      }),
      catchError(error => {
        console.warn(`❌ Failed to preload route: ${route.path}`, error);
        return EMPTY;
      })
    );
  }

  /**
   * Determine if we should preload based on network and device conditions
   */
  private shouldPreload(): boolean {
    // Check if we're on a slow connection
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      if (connection && (
        connection.effectiveType === 'slow-2g' || 
        connection.effectiveType === '2g' ||
        connection.saveData
      )) {
        return false;
      }
    }

    // Check if device has limited memory
    if ('deviceMemory' in navigator) {
      const deviceMemory = (navigator as any).deviceMemory;
      if (deviceMemory && deviceMemory < 4) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get preloading delay based on priority
   */
  private getDelayForPriority(priority: string, customDelay?: number): number {
    if (customDelay !== undefined) {
      return customDelay;
    }

    switch (priority) {
      case 'high':
        return 100; // Load almost immediately
      case 'medium':
        return 2000; // Load after 2 seconds
      case 'low':
        return 5000; // Load after 5 seconds
      default:
        return 2000;
    }
  }

  /**
   * Get preloaded modules list
   */
  getLoadedModules(): string[] {
    return Array.from(this.loadedModules);
  }

  /**
   * Clear preloaded modules cache
   */
  clearCache(): void {
    this.loadedModules.clear();
  }
}