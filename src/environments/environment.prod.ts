/**
 * Production Environment Configuration
 * 
 * Configuration for production environment with
 * optimized bundle settings.
 */

export const environment = {
  production: true,
  
  // Bundle optimization settings for production
  bundleOptimization: {
    enableDynamicImports: true,
    minChunkSize: 50000, // 50KB minimum chunk size
    maxChunkSize: 500000, // 500KB maximum chunk size
    enablePreloading: true, // Enable intelligent preloading
    enableTreeShaking: true // Enable tree shaking for smaller bundles
  },

  // API endpoints
  api: {
    baseUrl: '/api',
    timeout: 30000
  },

  // OAuth Configuration (production - configure in deployment)
  oauth: {
    issuer: 'https://your-oauth-server.com',
    clientId: 'your-production-client-id',
    responseType: 'code',
    scope: 'openid profile email',
    showDebugInformation: false,
    oidc: true,
    enabled: true // Enabled in production
  },

  // Feature flags
  features: {
    encryption: true,
    oauth: true,
    analytics: true,
    debugMode: false
  },

  // Logging configuration
  logging: {
    level: 'error',
    enableConsoleLogging: false,
    enablePerformanceLogging: false
  }
};