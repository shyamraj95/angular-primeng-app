/**
 * Vite Configuration for Bundle Optimization
 * 
 * Configures Vite to optimize bundle size and reduce chunk sizes
 * for better development and production performance.
 */
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // Development server optimizations
  server: {
    hmr: {
      overlay: false
    }
  },

  // Build optimizations
  build: {
    // Chunk size warning limit (500kb)
    chunkSizeWarningLimit: 500,
    
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching
        manualChunks: {
          // Angular core
          'angular-core': [
            '@angular/core',
            '@angular/common',
            '@angular/platform-browser'
          ],
          
          // Angular forms and router
          'angular-features': [
            '@angular/forms',
            '@angular/router',
            '@angular/animations'
          ],
          
          // RxJS
          'rxjs': ['rxjs'],
          
          // PrimeNG UI components
          'primeng-core': [
            'primeng/button',
            'primeng/inputtext',
            'primeng/password',
            'primeng/avatar',
            'primeng/progressspinner',
            'primeng/tooltip'
          ],
          
          // PrimeNG advanced components
          'primeng-advanced': [
            'primeng/drawer',
            'primeng/selectbutton',
            'primeng/select',
            'primeng/slider',
            'primeng/colorpicker',
            'primeng/checkbox'
          ],
          
          // OAuth and other vendors
          'vendor': [
            'angular-oauth2-oidc'
          ]
        }
      }
    }
  },

  // Dependency optimization
  optimizeDeps: {
    // Pre-bundle these dependencies
    include: [
      '@angular/core',
      '@angular/common',
      '@angular/forms',
      '@angular/router',
      'rxjs',
      'primeng/button',
      'primeng/inputtext',
      'primeng/password'
    ],
    
    // Don't pre-bundle these (they'll be loaded dynamically)
    exclude: [
      'primeng/drawer',
      'primeng/selectbutton',
      'primeng/select',
      'primeng/slider',
      'primeng/colorpicker',
      'primeng/checkbox'
    ]
  },

  // Define aliases for cleaner imports
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@core': resolve(__dirname, 'src/app/core'),
      '@shared': resolve(__dirname, 'src/app/shared'),
      '@features': resolve(__dirname, 'src/app/features'),
      '@layout': resolve(__dirname, 'src/app/layout')
    }
  },

  // CSS optimization
  css: {
    devSourcemap: false
  }
});