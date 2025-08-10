/**
 * Encryption Configuration Service
 * 
 * Manages encryption settings and determines which requests should be encrypted.
 * Provides centralized configuration for the encryption interceptor with:
 * 
 * - Route-based encryption rules
 * - Global encryption toggle
 * - Content type filtering
 * - Environment-based configuration
 * - Server public key management
 */
import { Injectable, signal, computed } from '@angular/core';
import { HttpRequest } from '@angular/common/http';

export interface EncryptionRule {
  pattern: string | RegExp;
  methods?: string[];
  encrypt?: boolean;
  contentTypes?: string[];
}

export interface EncryptionConfig {
  enabled: boolean;
  serverPublicKeyEndpoint: string;
  encryptionHeader: string;
  keyExchangeHeader: string;
  rules: EncryptionRule[];
  defaultEncrypt: boolean;
  excludePatterns: (string | RegExp)[];
}

@Injectable({
  providedIn: 'root'
})
export class EncryptionConfigService {
  // Private signals for reactive configuration
  private readonly _config = signal<EncryptionConfig>(this.getDefaultConfig());
  private readonly _serverPublicKey = signal<JsonWebKey | null>(null);
  private readonly _keyExchangeComplete = signal(false);

  // Public readonly signals
  readonly config = this._config.asReadonly();
  readonly serverPublicKey = this._serverPublicKey.asReadonly();
  readonly keyExchangeComplete = this._keyExchangeComplete.asReadonly();

  // Computed signals for derived state
  readonly isEncryptionEnabled = computed(() => 
    this._config().enabled && this._keyExchangeComplete()
  );

  readonly encryptionRules = computed(() => this._config().rules);

  constructor() {
    this.loadConfigFromEnvironment();
  }

  /**
   * Get default encryption configuration
   * @returns Default EncryptionConfig
   */
  private getDefaultConfig(): EncryptionConfig {
    return {
      enabled: true,
      serverPublicKeyEndpoint: '/api/encryption/public-key',
      encryptionHeader: 'X-Encryption-Enabled',
      keyExchangeHeader: 'X-Client-Public-Key',
      defaultEncrypt: false,
      rules: [
        // Encrypt all authentication requests
        {
          pattern: /\/api\/auth\//,
          methods: ['POST', 'PUT', 'PATCH'],
          encrypt: true,
          contentTypes: ['application/json']
        },
        // Encrypt user data requests
        {
          pattern: /\/api\/users\/.*\/settings/,
          methods: ['POST', 'PUT', 'PATCH'],
          encrypt: true,
          contentTypes: ['application/json']
        },
        // Encrypt sensitive profile data
        {
          pattern: /\/api\/profile/,
          methods: ['POST', 'PUT', 'PATCH'],
          encrypt: true,
          contentTypes: ['application/json']
        },
        // Encrypt payment-related requests
        {
          pattern: /\/api\/payments/,
          encrypt: true,
          contentTypes: ['application/json']
        },
        // Encrypt personal information
        {
          pattern: /\/api\/personal/,
          encrypt: true,
          contentTypes: ['application/json']
        }
      ],
      excludePatterns: [
        // Exclude public endpoints
        /\/api\/public\//,
        // Exclude health checks
        /\/api\/health/,
        // Exclude static assets
        /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/,
        // Exclude key exchange endpoint itself
        /\/api\/encryption\/public-key/
      ]
    };
  }

  /**
   * Load configuration from environment or external source
   */
  private loadConfigFromEnvironment(): void {
    // In a real application, you might load this from:
    // - Environment variables
    // - External configuration service
    // - Feature flags service
    
    // For now, we'll use the default configuration
    // You can extend this to load from actual environment
    const envConfig = this.getEnvironmentConfig();
    this.updateConfig(envConfig);
  }

  /**
   * Get environment-specific configuration overrides
   * @returns Partial EncryptionConfig with environment overrides
   */
  private getEnvironmentConfig(): Partial<EncryptionConfig> {
    // Check if we're in development mode
    const isDevelopment = !('production' in window) || 
                         window.location.hostname === 'localhost' ||
                         window.location.hostname === '127.0.0.1';

    if (isDevelopment) {
      return {
        // You might want to disable encryption in development
        // enabled: false,
        serverPublicKeyEndpoint: '/api/encryption/public-key'
      };
    }

    return {
      enabled: true,
      serverPublicKeyEndpoint: '/api/encryption/public-key'
    };
  }

  /**
   * Update encryption configuration
   * @param updates Partial configuration updates
   */
  updateConfig(updates: Partial<EncryptionConfig>): void {
    this._config.update(current => ({ ...current, ...updates }));
  }

  /**
   * Set server public key after successful key exchange
   * @param publicKey Server's public key in JWK format
   */
  setServerPublicKey(publicKey: JsonWebKey): void {
    this._serverPublicKey.set(publicKey);
    this._keyExchangeComplete.set(true);
  }

  /**
   * Reset key exchange state
   */
  resetKeyExchange(): void {
    this._serverPublicKey.set(null);
    this._keyExchangeComplete.set(false);
  }

  /**
   * Determine if a request should be encrypted based on configuration rules
   * @param request HttpRequest to evaluate
   * @returns True if request should be encrypted
   */
  shouldEncryptRequest(request: HttpRequest<any>): boolean {
    const config = this._config();

    // Check if encryption is globally disabled
    if (!config.enabled || !this._keyExchangeComplete()) {
      return false;
    }

    // Check if request should be excluded
    if (this.isExcludedRequest(request)) {
      return false;
    }

    // Check if request matches any encryption rules
    const matchingRule = this.findMatchingRule(request);
    if (matchingRule) {
      return matchingRule.encrypt ?? true;
    }

    // Fall back to default encryption setting
    return config.defaultEncrypt;
  }

  /**
   * Check if request matches exclusion patterns
   * @param request HttpRequest to check
   * @returns True if request should be excluded from encryption
   */
  private isExcludedRequest(request: HttpRequest<any>): boolean {
    const config = this._config();
    const url = request.url;

    return config.excludePatterns.some(pattern => {
      if (pattern instanceof RegExp) {
        return pattern.test(url);
      }
      return url.includes(pattern);
    });
  }

  /**
   * Find encryption rule that matches the request
   * @param request HttpRequest to match
   * @returns Matching EncryptionRule or null
   */
  private findMatchingRule(request: HttpRequest<any>): EncryptionRule | null {
    const config = this._config();
    const url = request.url;
    const method = request.method.toUpperCase();
    const contentType = request.headers.get('Content-Type') || '';

    return config.rules.find(rule => {
      // Check URL pattern match
      const urlMatches = rule.pattern instanceof RegExp 
        ? rule.pattern.test(url)
        : url.includes(rule.pattern);

      if (!urlMatches) {
        return false;
      }

      // Check method match (if specified)
      if (rule.methods && rule.methods.length > 0) {
        const methodMatches = rule.methods.some(m => 
          m.toUpperCase() === method
        );
        if (!methodMatches) {
          return false;
        }
      }

      // Check content type match (if specified)
      if (rule.contentTypes && rule.contentTypes.length > 0) {
        const contentTypeMatches = rule.contentTypes.some(ct => 
          contentType.includes(ct)
        );
        if (!contentTypeMatches) {
          return false;
        }
      }

      return true;
    }) || null;
  }

  /**
   * Get encryption headers for request
   * @returns Object containing encryption headers
   */
  getEncryptionHeaders(): Record<string, string> {
    const config = this._config();
    return {
      [config.encryptionHeader]: 'true'
    };
  }

  /**
   * Get key exchange headers for initial handshake
   * @param clientPublicKey Client's public key in JWK format
   * @returns Object containing key exchange headers
   */
  getKeyExchangeHeaders(clientPublicKey: JsonWebKey): Record<string, string> {
    const config = this._config();
    return {
      [config.keyExchangeHeader]: JSON.stringify(clientPublicKey),
      'Content-Type': 'application/json'
    };
  }

  /**
   * Enable or disable encryption globally
   * @param enabled Whether encryption should be enabled
   */
  setEncryptionEnabled(enabled: boolean): void {
    this.updateConfig({ enabled });
  }

  /**
   * Add a new encryption rule
   * @param rule EncryptionRule to add
   */
  addEncryptionRule(rule: EncryptionRule): void {
    this._config.update(current => ({
      ...current,
      rules: [...current.rules, rule]
    }));
  }

  /**
   * Remove encryption rule by pattern
   * @param pattern Pattern to remove (string or RegExp)
   */
  removeEncryptionRule(pattern: string | RegExp): void {
    this._config.update(current => ({
      ...current,
      rules: current.rules.filter(rule => rule.pattern !== pattern)
    }));
  }

  /**
   * Check if request contains sensitive data that should always be encrypted
   * @param request HttpRequest to check
   * @returns True if request contains sensitive data
   */
  containsSensitiveData(request: HttpRequest<any>): boolean {
    if (!request.body) {
      return false;
    }

    // List of field names that indicate sensitive data
    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'key',
      'ssn',
      'creditCard',
      'bankAccount',
      'email',
      'phone',
      'address',
      'personalInfo'
    ];

    const bodyString = typeof request.body === 'string' 
      ? request.body 
      : JSON.stringify(request.body);

    return sensitiveFields.some(field => 
      bodyString.toLowerCase().includes(field.toLowerCase())
    );
  }
}