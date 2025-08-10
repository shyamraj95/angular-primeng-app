/**
 * Application Configuration
 * 
 * This file configures the Angular 20 application with:
 * - Zoneless change detection for improved performance
 * - HTTP client with custom interceptors
 * - OAuth2 authentication
 * - Router configuration
 * - Browser animations support
 */

// Angular core providers
import { 
  ApplicationConfig, 
  provideZonelessChangeDetection,
  importProvidersFrom
} from '@angular/core';
import { provideRouter, withPreloading } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

// Application routes configuration
import { routes } from './app.routes';
import { CustomPreloadingStrategy } from './core/strategies/preloading.strategy';
// HTTP interceptors for JWT tokens, error handling, loading states, and encryption
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { encryptionInterceptor } from './core/interceptors/encryption.interceptor';

/**
 * Main application configuration
 * 
 * Providers are configured in the following order:
 * 1. Zoneless change detection - Replaces Zone.js for better performance
 * 2. HTTP client with interceptors - Encryption, JWT auth, error handling, loading states
 * 3. Router with lazy loading support
 * 4. OAuth2 client for authentication
 * 5. Browser animations for PrimeNG components
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // Enable zoneless change detection (Angular 20 feature)
    // Improves performance by eliminating Zone.js overhead
    provideZonelessChangeDetection(),
    
    // HTTP client with functional interceptors
    provideHttpClient(
      withInterceptors([
        encryptionInterceptor, // Encrypts sensitive requests/responses (AES + RSA)
        jwtInterceptor,        // Adds JWT tokens to requests
        errorInterceptor,      // Handles HTTP errors globally  
        loadingInterceptor     // Manages loading states
      ])
    ),
    
    // Router with lazy loading support and intelligent preloading
    provideRouter(routes, withPreloading(CustomPreloadingStrategy)),
    
    // OAuth2 client for PKCE authentication flow
    provideOAuthClient(),
    
    // Browser animations required for PrimeNG components
    importProvidersFrom(BrowserAnimationsModule)
  ]
};
