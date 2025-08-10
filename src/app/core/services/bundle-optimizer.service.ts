/**
 * Bundle Optimizer Service
 * 
 * Provides runtime bundle optimization and monitoring:
 * - Tracks chunk loading performance
 * - Implements dynamic imports for heavy components
 * - Monitors memory usage
 * - Provides lazy loading utilities
 */
import { Injectable, signal, computed } from '@angular/core';
import { Observable, from, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: MemoryInfo;
}

export interface ChunkLoadMetrics {
  chunkName: string;
  loadTime: number;
  size?: number;
  success: boolean;
  error?: string;
}

export interface BundleStats {
  totalChunks: number;
  loadedChunks: number;
  failedChunks: number;
  averageLoadTime: number;
  totalLoadTime: number;
}

@Injectable({
  providedIn: 'root'
})
export class BundleOptimizerService {
  // Private signals for metrics tracking
  private readonly _chunkMetrics = signal<ChunkLoadMetrics[]>([]);
  private readonly _loadedComponents = signal<Set<string>>(new Set());

  // Public readonly signals
  readonly chunkMetrics = this._chunkMetrics.asReadonly();
  readonly loadedComponents = this._loadedComponents.asReadonly();

  // Computed statistics
  readonly bundleStats = computed<BundleStats>(() => {
    const metrics = this._chunkMetrics();
    const totalChunks = metrics.length;
    const loadedChunks = metrics.filter(m => m.success).length;
    const failedChunks = metrics.filter(m => !m.success).length;
    const totalLoadTime = metrics.reduce((sum, m) => sum + m.loadTime, 0);
    const averageLoadTime = totalChunks > 0 ? totalLoadTime / totalChunks : 0;

    return {
      totalChunks,
      loadedChunks,
      failedChunks,
      averageLoadTime,
      totalLoadTime
    };
  });

  /**
   * Lazy load a component with performance tracking
   */
  loadComponent<T>(
    componentName: string,
    importFn: () => Promise<{ [key: string]: T }>
  ): Observable<T> {
    const startTime = performance.now();
    
    return from(importFn()).pipe(
      map(module => {
        // Get the component from the module (assumes default export or named export)
        const component = module[Object.keys(module)[0]] as T;
        return component;
      }),
      tap(() => {
        const endTime = performance.now();
        const loadTime = endTime - startTime;
        
        this.recordChunkMetrics({
          chunkName: componentName,
          loadTime,
          success: true
        });

        this._loadedComponents.update(loaded => new Set([...loaded, componentName]));
        
        console.debug(`📦 Component ${componentName} loaded in ${loadTime.toFixed(2)}ms`);
      }),
      catchError(error => {
        const endTime = performance.now();
        const loadTime = endTime - startTime;
        
        this.recordChunkMetrics({
          chunkName: componentName,
          loadTime,
          success: false,
          error: error.message
        });

        console.error(`❌ Failed to load component ${componentName}:`, error);
        throw error;
      })
    );
  }

  /**
   * Preload components based on priority
   */
  preloadComponents(components: Array<{
    name: string;
    importFn: () => Promise<any>;
    priority: number;
  }>): void {
    // Sort by priority (higher priority first)
    const sortedComponents = components.sort((a, b) => b.priority - a.priority);
    
    sortedComponents.forEach((component, index) => {
      // Stagger loading based on priority
      const delay = index * 100; // 100ms between each component
      
      setTimeout(() => {
        this.loadComponent(component.name, component.importFn).subscribe({
          next: () => console.debug(`✅ Preloaded ${component.name}`),
          error: (err) => console.warn(`⚠️ Failed to preload ${component.name}:`, err)
        });
      }, delay);
    });
  }

  /**
   * Check if component is already loaded
   */
  isComponentLoaded(componentName: string): boolean {
    return this._loadedComponents().has(componentName);
  }

  /**
   * Get loading performance for a specific component
   */
  getComponentMetrics(componentName: string): ChunkLoadMetrics | null {
    return this._chunkMetrics().find(m => m.chunkName === componentName) || null;
  }

  /**
   * Record chunk loading metrics
   */
  private recordChunkMetrics(metrics: ChunkLoadMetrics): void {
    this._chunkMetrics.update(current => [...current, metrics]);
  }

  /**
   * Clear metrics (useful for testing or memory management)
   */
  clearMetrics(): void {
    this._chunkMetrics.set([]);
    this._loadedComponents.set(new Set());
  }

  /**
   * Get memory usage information (if available)
   */
  getMemoryUsage(): MemoryInfo | null {
    const performanceWithMemory = performance as PerformanceWithMemory;
    if (performanceWithMemory.memory) {
      return {
        usedJSHeapSize: performanceWithMemory.memory.usedJSHeapSize,
        totalJSHeapSize: performanceWithMemory.memory.totalJSHeapSize,
        jsHeapSizeLimit: performanceWithMemory.memory.jsHeapSizeLimit
      };
    }
    return null;
  }

  /**
   * Monitor bundle loading performance
   */
  startPerformanceMonitoring(): void {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name.includes('chunk-') && entry.entryType === 'navigation') {
            console.debug('📊 Chunk load performance:', {
              name: entry.name,
              duration: entry.duration,
              startTime: entry.startTime
            });
          }
        }
      });
      
      observer.observe({ entryTypes: ['navigation', 'resource'] });
    }
  }

  /**
   * Get recommendations for bundle optimization
   */
  getOptimizationRecommendations(): string[] {
    const stats = this.bundleStats();
    const recommendations: string[] = [];

    if (stats.averageLoadTime > 1000) {
      recommendations.push('Consider implementing more aggressive code splitting');
    }

    if (stats.failedChunks > 0) {
      recommendations.push('Some chunks are failing to load - check network conditions');
    }

    if (stats.totalChunks > 10) {
      recommendations.push('Consider bundling related components together to reduce HTTP requests');
    }

    const memoryUsage = this.getMemoryUsage();
    if (memoryUsage && memoryUsage.usedJSHeapSize > 50 * 1024 * 1024) { // 50MB
      recommendations.push('Memory usage is high - consider lazy loading more components');
    }

    return recommendations;
  }

  /**
   * Export performance data for analysis
   */
  exportPerformanceData(): {
    metrics: ChunkLoadMetrics[];
    stats: BundleStats;
    recommendations: string[];
    timestamp: string;
  } {
    return {
      metrics: this._chunkMetrics(),
      stats: this.bundleStats(),
      recommendations: this.getOptimizationRecommendations(),
      timestamp: new Date().toISOString()
    };
  }
}