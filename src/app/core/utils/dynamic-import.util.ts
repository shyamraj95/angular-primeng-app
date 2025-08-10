/**
 * Dynamic Import Utilities
 * 
 * Provides utilities for dynamic imports and lazy loading components
 * to reduce initial bundle size and improve loading performance.
 */

/**
 * Dynamically import PrimeNG components only when needed
 */
export class PrimeNGDynamicImports {
  // Cache for loaded components
  private static componentCache = new Map<string, Promise<any>>();

  /**
   * Dynamically import PrimeNG Drawer component
   */
  static async getDrawer() {
    const cacheKey = 'primeng-drawer';
    if (!this.componentCache.has(cacheKey)) {
      this.componentCache.set(cacheKey, import('primeng/drawer').then(m => m.Drawer));
    }
    return this.componentCache.get(cacheKey)!;
  }

  /**
   * Dynamically import PrimeNG SelectButton component
   */
  static async getSelectButton() {
    const cacheKey = 'primeng-selectbutton';
    if (!this.componentCache.has(cacheKey)) {
      this.componentCache.set(cacheKey, import('primeng/selectbutton').then(m => m.SelectButton));
    }
    return this.componentCache.get(cacheKey)!;
  }

  /**
   * Dynamically import PrimeNG Select component
   */
  static async getSelect() {
    const cacheKey = 'primeng-select';
    if (!this.componentCache.has(cacheKey)) {
      this.componentCache.set(cacheKey, import('primeng/select').then(m => m.Select));
    }
    return this.componentCache.get(cacheKey)!;
  }

  /**
   * Dynamically import PrimeNG Slider component
   */
  static async getSlider() {
    const cacheKey = 'primeng-slider';
    if (!this.componentCache.has(cacheKey)) {
      this.componentCache.set(cacheKey, import('primeng/slider').then(m => m.Slider));
    }
    return this.componentCache.get(cacheKey)!;
  }

  /**
   * Dynamically import PrimeNG ColorPicker component
   */
  static async getColorPicker() {
    const cacheKey = 'primeng-colorpicker';
    if (!this.componentCache.has(cacheKey)) {
      this.componentCache.set(cacheKey, import('primeng/colorpicker').then(m => m.ColorPicker));
    }
    return this.componentCache.get(cacheKey)!;
  }

  /**
   * Dynamically import PrimeNG Checkbox component
   */
  static async getCheckbox() {
    const cacheKey = 'primeng-checkbox';
    if (!this.componentCache.has(cacheKey)) {
      this.componentCache.set(cacheKey, import('primeng/checkbox').then(m => m.Checkbox));
    }
    return this.componentCache.get(cacheKey)!;
  }

  /**
   * Clear component cache (useful for memory management)
   */
  static clearCache() {
    this.componentCache.clear();
  }

  /**
   * Get cache statistics
   */
  static getCacheStats() {
    return {
      cachedComponents: Array.from(this.componentCache.keys()),
      cacheSize: this.componentCache.size
    };
  }
}

/**
 * Utility for creating lazy-loaded component references
 */
export function createLazyComponent<T>(importFn: () => Promise<T>) {
  let componentPromise: Promise<T> | null = null;
  
  return {
    load: (): Promise<T> => {
      if (!componentPromise) {
        componentPromise = importFn();
      }
      return componentPromise;
    },
    isLoaded: (): boolean => componentPromise !== null
  };
}

/**
 * Preload components with intelligent timing
 */
export function preloadComponents(
  components: Array<{
    name: string;
    loader: () => Promise<any>;
    priority: 'high' | 'medium' | 'low';
  }>
): Promise<void[]> {
  const priorityDelays = {
    high: 0,
    medium: 2000,
    low: 5000
  };

  const promises = components.map(component => 
    new Promise<void>(resolve => {
      const delay = priorityDelays[component.priority];
      setTimeout(async () => {
        try {
          await component.loader();
          console.debug(`✅ Preloaded ${component.name}`);
        } catch (error) {
          console.warn(`⚠️ Failed to preload ${component.name}:`, error);
        }
        resolve();
      }, delay);
    })
  );

  return Promise.all(promises);
}

/**
 * Monitor loading performance
 */
export function measureLoadTime<T>(
  name: string,
  loadFn: () => Promise<T>
): Promise<T> {
  const startTime = performance.now();
  
  return loadFn().then(
    result => {
      const endTime = performance.now();
      console.debug(`📊 ${name} loaded in ${(endTime - startTime).toFixed(2)}ms`);
      return result;
    },
    error => {
      const endTime = performance.now();
      console.error(`❌ ${name} failed to load after ${(endTime - startTime).toFixed(2)}ms:`, error);
      throw error;
    }
  );
}