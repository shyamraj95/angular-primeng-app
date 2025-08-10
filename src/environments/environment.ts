/**
 * Development Environment Configuration
 * 
 * Configuration for development environment including
 * bundle optimization settings.
 */

export const environment = {
  production: false,
  
  // Bundle optimization settings for development
  bundleOptimization: {
    enableDynamicImports: true,
    minChunkSize: 20000, // 20KB minimum chunk size
    maxChunkSize: 200000, // 200KB maximum chunk size
    enablePreloading: false, // Disable preloading in development
    enableTreeShaking: false // Disable tree shaking in development for faster builds
  },

  // API endpoints
  api: {
    baseUrl: 'http://localhost:3000/api',
    timeout: 10000
  },

  // OAuth Configuration (development - use dummy values)
  oauth: {
    issuer: 'https://dev-oauth.example.com',
    clientId: 'dev-client-id',
    responseType: 'code',
    scope: 'openid profile email',
    showDebugInformation: false,
    oidc: true,
    enabled: false // Disabled in development
  },

  // Feature flags
  features: {
    encryption: true,
    oauth: false, // Disable OAuth in development
    analytics: false,
    debugMode: true
  },

  // Logging configuration
  logging: {
    level: 'debug',
    enableConsoleLogging: true,
    enablePerformanceLogging: true
  }
};