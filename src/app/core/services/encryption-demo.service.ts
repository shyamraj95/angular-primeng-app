/**
 * Encryption Demo Service
 * 
 * Provides example usage and testing utilities for the encryption system.
 * Demonstrates how to:
 * 
 * - Configure encryption rules
 * - Test encryption/decryption functionality
 * - Monitor encryption performance
 * - Handle encryption errors
 * - Integrate with existing services
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';

import { EncryptionService } from './encryption.service';
import { EncryptionConfigService } from './encryption-config.service';

export interface EncryptionTestResult {
  success: boolean;
  operation: string;
  duration: number;
  error?: string;
  dataSize?: number;
}

export interface EncryptionPerformanceMetrics {
  keyGenerationTime: number;
  encryptionTime: number;
  decryptionTime: number;
  keyExchangeTime: number;
  totalTime: number;
  dataSize: number;
}

@Injectable({
  providedIn: 'root'
})
export class EncryptionDemoService {
  private readonly http = inject(HttpClient);
  private readonly encryptionService = inject(EncryptionService);
  private readonly configService = inject(EncryptionConfigService);

  /**
   * Test basic encryption/decryption functionality
   * @param testData Data to encrypt and decrypt
   * @returns Promise resolving to test results
   */
  async testEncryptionRoundTrip(testData: any = { message: 'Hello, World!', timestamp: Date.now() }): Promise<EncryptionTestResult[]> {
    const results: EncryptionTestResult[] = [];

    try {
      // Test 1: Key generation
      const keyGenStart = performance.now();
      const clientPublicKey = await this.encryptionService.getClientPublicKey();
      const keyGenEnd = performance.now();
      
      results.push({
        success: !!clientPublicKey,
        operation: 'Key Generation',
        duration: keyGenEnd - keyGenStart
      });

      // Test 2: Set mock server public key for testing
      const mockServerKey = await this.generateMockServerKey();
      await this.encryptionService.setServerPublicKey(mockServerKey);
      this.configService.setServerPublicKey(mockServerKey);

      // Test 3: Encryption
      const encryptStart = performance.now();
      const encryptionResult = await this.encryptionService.encryptData(testData);
      const encryptEnd = performance.now();

      results.push({
        success: !!encryptionResult.encryptedData,
        operation: 'Encryption',
        duration: encryptEnd - encryptStart,
        dataSize: JSON.stringify(testData).length
      });

      // Test 4: Decryption
      const decryptStart = performance.now();
      const decryptedData = await this.encryptionService.decryptData({
        encryptedData: encryptionResult.encryptedData,
        encryptedKey: encryptionResult.encryptedKey,
        iv: encryptionResult.iv,
        salt: encryptionResult.salt,
        authTag: encryptionResult.authTag
      });
      const decryptEnd = performance.now();

      const decryptionSuccess = JSON.stringify(decryptedData) === JSON.stringify(testData);
      
      results.push({
        success: decryptionSuccess,
        operation: 'Decryption',
        duration: decryptEnd - decryptStart
      });

      return results;
    } catch (error) {
      results.push({
        success: false,
        operation: 'Test Failed',
        duration: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return results;
    }
  }

  /**
   * Generate a mock server public key for testing
   * @returns Promise resolving to mock server public key
   */
  private async generateMockServerKey(): Promise<JsonWebKey> {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256'
      },
      true,
      ['encrypt', 'decrypt']
    );

    return await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  }

  /**
   * Measure encryption performance with various data sizes
   * @returns Promise resolving to performance metrics
   */
  async measurePerformance(): Promise<EncryptionPerformanceMetrics[]> {
    const dataSizes = [1024, 10240, 102400, 1048576]; // 1KB, 10KB, 100KB, 1MB
    const results: EncryptionPerformanceMetrics[] = [];

    for (const size of dataSizes) {
      const testData = this.generateTestData(size);
      const metrics = await this.measureSinglePerformance(testData);
      results.push({
        ...metrics,
        dataSize: size
      });
    }

    return results;
  }

  /**
   * Generate test data of specified size
   * @param size Size in bytes
   * @returns Test data object
   */
  private generateTestData(size: number): any {
    const data = {
      id: Date.now(),
      content: 'A'.repeat(Math.max(0, size - 100)), // Approximate size
      metadata: {
        created: new Date().toISOString(),
        size: size
      }
    };
    return data;
  }

  /**
   * Measure performance for single encryption/decryption cycle
   * @param testData Data to test with
   * @returns Promise resolving to performance metrics
   */
  private async measureSinglePerformance(testData: any): Promise<EncryptionPerformanceMetrics> {
    const totalStart = performance.now();

    // Key generation
    const keyGenStart = performance.now();
    await this.encryptionService.getClientPublicKey();
    const keyGenEnd = performance.now();

    // Mock key exchange
    const keyExchangeStart = performance.now();
    const mockServerKey = await this.generateMockServerKey();
    await this.encryptionService.setServerPublicKey(mockServerKey);
    const keyExchangeEnd = performance.now();

    // Encryption
    const encryptStart = performance.now();
    const encryptionResult = await this.encryptionService.encryptData(testData);
    const encryptEnd = performance.now();

    // Decryption
    const decryptStart = performance.now();
    await this.encryptionService.decryptData({
      encryptedData: encryptionResult.encryptedData,
      encryptedKey: encryptionResult.encryptedKey,
      iv: encryptionResult.iv,
      salt: encryptionResult.salt,
      authTag: encryptionResult.authTag
    });
    const decryptEnd = performance.now();

    const totalEnd = performance.now();

    return {
      keyGenerationTime: keyGenEnd - keyGenStart,
      keyExchangeTime: keyExchangeEnd - keyExchangeStart,
      encryptionTime: encryptEnd - encryptStart,
      decryptionTime: decryptEnd - decryptStart,
      totalTime: totalEnd - totalStart,
      dataSize: JSON.stringify(testData).length
    };
  }

  /**
   * Test encrypted HTTP requests
   * @returns Observable of test results
   */
  testEncryptedHttpRequest(): Observable<any> {
    const testPayload = {
      username: 'testuser@example.com',
      password: 'securePassword123!',
      personalInfo: {
        ssn: '123-45-6789',
        creditCard: '4111-1111-1111-1111'
      }
    };

    // This will trigger the encryption interceptor
    return this.http.post('/api/auth/login', testPayload).pipe(
      tap(response => {
        console.log('Encrypted request successful:', response);
      }),
      catchError(error => {
        console.error('Encrypted request failed:', error);
        throw error;
      })
    );
  }

  /**
   * Configure encryption for specific endpoints
   */
  configureEncryptionRules(): void {
    // Add rule for API endpoints that handle sensitive data
    this.configService.addEncryptionRule({
      pattern: /\/api\/sensitive/,
      encrypt: true,
      contentTypes: ['application/json']
    });

    // Add rule for file uploads (if needed)
    this.configService.addEncryptionRule({
      pattern: /\/api\/upload/,
      methods: ['POST', 'PUT'],
      encrypt: true,
      contentTypes: ['multipart/form-data', 'application/octet-stream']
    });

    // Add rule for configuration updates
    this.configService.addEncryptionRule({
      pattern: /\/api\/config/,
      methods: ['POST', 'PUT', 'PATCH'],
      encrypt: true
    });
  }

  /**
   * Get current encryption configuration status
   * @returns Object containing configuration status
   */
  getEncryptionStatus(): any {
    return {
      encryptionEnabled: this.configService.isEncryptionEnabled(),
      keyExchangeComplete: this.configService.keyExchangeComplete(),
      serviceReady: this.encryptionService.isReady(),
      configRules: this.configService.encryptionRules().length,
      serverPublicKeySet: !!this.configService.serverPublicKey()
    };
  }

  /**
   * Demonstrate encryption configuration changes
   */
  demonstrateConfiguration(): void {
    console.group('Encryption Configuration Demo');

    // Show current status
    console.log('Initial status:', this.getEncryptionStatus());

    // Add custom encryption rules
    this.configureEncryptionRules();
    console.log('After adding rules:', this.getEncryptionStatus());

    // Toggle encryption
    this.configService.setEncryptionEnabled(false);
    console.log('After disabling:', this.getEncryptionStatus());

    this.configService.setEncryptionEnabled(true);
    console.log('After re-enabling:', this.getEncryptionStatus());

    console.groupEnd();
  }

  /**
   * Test error handling scenarios
   * @returns Promise resolving to error test results
   */
  async testErrorHandling(): Promise<EncryptionTestResult[]> {
    const results: EncryptionTestResult[] = [];

    try {
      // Test 1: Encryption without server key
      this.configService.resetKeyExchange();
      const encryptStart = performance.now();
      
      try {
        await this.encryptionService.encryptData({ test: 'data' });
        results.push({
          success: false,
          operation: 'Encryption without server key',
          duration: performance.now() - encryptStart,
          error: 'Should have failed but did not'
        });
      } catch (error) {
        results.push({
          success: true, // Expected to fail
          operation: 'Encryption without server key',
          duration: performance.now() - encryptStart,
          error: error instanceof Error ? error.message : 'Expected error'
        });
      }

      // Test 2: Decryption with invalid data
      const decryptStart = performance.now();
      try {
        await this.encryptionService.decryptData({
          encryptedData: 'invalid',
          encryptedKey: 'invalid',
          iv: 'invalid',
          salt: 'invalid',
          authTag: 'invalid'
        });
        results.push({
          success: false,
          operation: 'Decryption with invalid data',
          duration: performance.now() - decryptStart,
          error: 'Should have failed but did not'
        });
      } catch (error) {
        results.push({
          success: true, // Expected to fail
          operation: 'Decryption with invalid data',
          duration: performance.now() - decryptStart,
          error: error instanceof Error ? error.message : 'Expected error'
        });
      }

      return results;
    } catch (error) {
      results.push({
        success: false,
        operation: 'Error handling test failed',
        duration: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return results;
    }
  }

  /**
   * Clean up and reset encryption service
   */
  cleanup(): void {
    this.encryptionService.clearKeys();
    this.configService.resetKeyExchange();
    console.log('Encryption service cleaned up');
  }
}