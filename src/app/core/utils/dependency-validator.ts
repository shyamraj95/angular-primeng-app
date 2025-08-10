/**
 * Dependency Validation Utility
 * 
 * Validates that services can be instantiated without circular dependencies.
 * Use this for debugging dependency injection issues.
 */
import { inject, Injector } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { OAuthService } from 'angular-oauth2-oidc';

export interface DependencyValidationResult {
  service: string;
  success: boolean;
  error?: string;
  dependencies?: string[];
}

export function validateDependencies(): DependencyValidationResult[] {
  const results: DependencyValidationResult[] = [];

  try {
    // Test HttpClient (should not cause circular dependency now)
    const http = inject(HttpClient);
    results.push({
      service: 'HttpClient',
      success: true,
      dependencies: ['Interceptors (JWT, Encryption, Error, Loading)']
    });
  } catch (error) {
    results.push({
      service: 'HttpClient',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  try {
    // Test Router
    const router = inject(Router);
    results.push({
      service: 'Router',
      success: true,
      dependencies: ['Routes']
    });
  } catch (error) {
    results.push({
      service: 'Router',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  try {
    // Test OAuthService
    const oauth = inject(OAuthService);
    results.push({
      service: 'OAuthService',
      success: true,
      dependencies: ['HttpClient (via angular-oauth2-oidc)']
    });
  } catch (error) {
    results.push({
      service: 'OAuthService',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  return results;
}

export function logDependencyValidation(): void {
  console.group('🔍 Dependency Validation');
  
  const results = validateDependencies();
  
  results.forEach(result => {
    if (result.success) {
      console.log(`✅ ${result.service}`, result.dependencies);
    } else {
      console.error(`❌ ${result.service}`, result.error);
    }
  });
  
  const successCount = results.filter(r => r.success).length;
  const totalCount = results.length;
  
  console.log(`\n📊 Summary: ${successCount}/${totalCount} services validated successfully`);
  
  if (successCount === totalCount) {
    console.log('🎉 All dependencies resolved correctly!');
  } else {
    console.warn('⚠️  Some dependencies have issues. Check the errors above.');
  }
  
  console.groupEnd();
}

/**
 * Check if we're in a development environment
 */
export function isDevelopmentMode(): boolean {
  return !('production' in window) || 
         window.location.hostname === 'localhost' ||
         window.location.hostname === '127.0.0.1' ||
         window.location.hostname === '0.0.0.0';
}

/**
 * Get environment information for debugging
 */
export function getEnvironmentInfo(): Record<string, any> {
  return {
    isDevelopment: isDevelopmentMode(),
    hostname: window.location.hostname,
    port: window.location.port,
    protocol: window.location.protocol,
    userAgent: navigator.userAgent,
    webCryptoSupported: !!window.crypto?.subtle,
    localStorageAvailable: (() => {
      try {
        localStorage.setItem('test', 'test');
        localStorage.removeItem('test');
        return true;
      } catch {
        return false;
      }
    })()
  };
}