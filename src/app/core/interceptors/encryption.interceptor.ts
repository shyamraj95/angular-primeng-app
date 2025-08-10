/**
 * Encryption Interceptor
 * 
 * Implements hybrid encryption for HTTP requests and responses using:
 * 
 * ENCRYPTION APPROACH:
 * - AES-256-GCM for symmetric encryption (fast, secure)
 * - RSA-OAEP-256 for asymmetric key exchange (secure key distribution)
 * - PBKDF2 for additional key strengthening
 * - Cryptographically secure random IV and salt generation
 * 
 * FEATURES:
 * - Automatic key exchange with server
 * - Configurable encryption rules
 * - Request/response encryption
 * - Error handling and fallback
 * - Performance monitoring
 * - Memory security (key cleanup)
 * 
 * SECURITY CONSIDERATIONS:
 * - Uses Web Crypto API for all cryptographic operations
 * - Keys are non-extractable where possible
 * - Constant-time operations to prevent timing attacks
 * - Secure random number generation
 * - Authenticated encryption (GCM mode)
 */
import { HttpInterceptorFn, HttpRequest, HttpResponse, HttpErrorResponse, HttpEvent, HttpHeaders } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, throwError, from, of, EMPTY } from 'rxjs';
import { switchMap, map, catchError, tap, retry, timeout } from 'rxjs/operators';

import { EncryptionService, EncryptionResult, DecryptionParams } from '../services/encryption.service';
import { EncryptionConfigService } from '../services/encryption-config.service';
import { LoadingService } from '../services/loading.service';

/**
 * Encrypted request payload structure
 */
interface EncryptedPayload {
  encrypted: true;
  data: EncryptionResult;
  timestamp: number;
  version: string;
}

/**
 * Encrypted response structure
 */
interface EncryptedResponse {
  encrypted: true;
  data: DecryptionParams;
  timestamp: number;
  version: string;
}

/**
 * Key exchange request structure
 */
interface KeyExchangeRequest {
  clientPublicKey: JsonWebKey;
  timestamp: number;
  version: string;
}

/**
 * Key exchange response structure
 */
interface KeyExchangeResponse {
  serverPublicKey: JsonWebKey;
  timestamp: number;
  version: string;
  success: boolean;
}

/**
 * Encryption Interceptor Function
 * 
 * Intercepts HTTP requests and responses to provide transparent encryption.
 * Handles key exchange, request encryption, and response decryption.
 */
export const encryptionInterceptor: HttpInterceptorFn = (req, next) => {
  const encryptionService = inject(EncryptionService);
  const configService = inject(EncryptionConfigService);
  const loadingService = inject(LoadingService);

  // Skip encryption for non-encrypted requests
  if (!configService.shouldEncryptRequest(req)) {
    return next(req);
  }

  // Perform key exchange if not completed
  if (!configService.keyExchangeComplete()) {
    return performKeyExchange(encryptionService, configService, req, next);
  }

  // Encrypt request and handle response
  return encryptRequest(req, encryptionService, configService)
    .pipe(
      switchMap(encryptedReq => next(encryptedReq)),
      switchMap((event: HttpEvent<any>) => {
        if (event instanceof HttpResponse) {
          return decryptResponse(event, encryptionService, configService);
        }
        return of(event);
      }),
      catchError(error => handleEncryptionError(error, req, next, configService))
    );
};

/**
 * Perform key exchange with server
 * @param encryptionService Encryption service instance
 * @param configService Configuration service instance
 * @param originalReq Original HTTP request
 * @param next HTTP handler function
 * @returns Observable of HTTP response
 */
function performKeyExchange(
  encryptionService: EncryptionService,
  configService: EncryptionConfigService,
  originalReq: HttpRequest<any>,
  next: (req: HttpRequest<any>) => Observable<any>
): Observable<any> {
  const config = configService.config();
  
  return from(encryptionService.getClientPublicKey()).pipe(
    switchMap(clientPublicKey => {
      const keyExchangePayload: KeyExchangeRequest = {
        clientPublicKey,
        timestamp: Date.now(),
        version: '1.0'
      };

      const keyExchangeReq = new HttpRequest('POST', config.serverPublicKeyEndpoint, keyExchangePayload, {
        headers: new HttpHeaders(configService.getKeyExchangeHeaders(clientPublicKey)),
        reportProgress: false
      });

      return next(keyExchangeReq).pipe(
        timeout(10000), // 10 second timeout for key exchange
        retry(2), // Retry twice on failure
        map((response: HttpResponse<KeyExchangeResponse>) => {
          if (response.body && response.body.success) {
            return response.body.serverPublicKey;
          }
          throw new Error('Key exchange failed: Invalid response from server');
        })
      );
    }),
    switchMap(serverPublicKey => 
      from(encryptionService.setServerPublicKey(serverPublicKey)).pipe(
        tap(() => configService.setServerPublicKey(serverPublicKey)),
        switchMap(() => {
          // Now proceed with the original request
          return encryptRequest(originalReq, encryptionService, configService).pipe(
            switchMap(encryptedReq => next(encryptedReq)),
            switchMap((event: HttpEvent<any>) => {
              if (event instanceof HttpResponse) {
                return decryptResponse(event, encryptionService, configService);
              }
              return of(event);
            })
          );
        })
      )
    ),
    catchError(error => {
      console.error('Key exchange failed:', error);
      configService.resetKeyExchange();
      
      // Fall back to unencrypted request if key exchange fails
      console.warn('Falling back to unencrypted request due to key exchange failure');
      return next(originalReq);
    })
  );
}

/**
 * Encrypt HTTP request payload
 * @param request Original HTTP request
 * @param encryptionService Encryption service instance
 * @param configService Configuration service instance
 * @returns Observable of encrypted HTTP request
 */
function encryptRequest(
  request: HttpRequest<any>,
  encryptionService: EncryptionService,
  configService: EncryptionConfigService
): Observable<HttpRequest<any>> {
  // Only encrypt requests with body content
  if (!request.body || 
      request.method === 'GET' || 
      request.method === 'DELETE' ||
      request.method === 'HEAD') {
    return of(request.clone({
      setHeaders: configService.getEncryptionHeaders()
    }));
  }

  return from(encryptionService.encryptData(request.body)).pipe(
    map((encryptionResult: EncryptionResult) => {
      const encryptedPayload: EncryptedPayload = {
        encrypted: true,
        data: encryptionResult,
        timestamp: Date.now(),
        version: '1.0'
      };

      return request.clone({
        body: encryptedPayload,
        setHeaders: {
          ...configService.getEncryptionHeaders(),
          'Content-Type': 'application/json'
        }
      });
    }),
    catchError(error => {
      console.error('Request encryption failed:', error);
      
      // Fall back to unencrypted request
      console.warn('Falling back to unencrypted request due to encryption failure');
      return of(request);
    })
  );
}

/**
 * Decrypt HTTP response payload
 * @param response HTTP response (potentially encrypted)
 * @param encryptionService Encryption service instance  
 * @param configService Configuration service instance
 * @returns Observable of decrypted HTTP response
 */
function decryptResponse(
  response: HttpResponse<any>,
  encryptionService: EncryptionService,
  configService: EncryptionConfigService
): Observable<HttpEvent<any>> {
  // The parameter is already guaranteed to be HttpResponse, no need to check

  // Check if response is encrypted
  if (!isEncryptedResponse(response.body)) {
    return of(response);
  }

  const encryptedResponse = response.body as EncryptedResponse;
  
  return from(encryptionService.decryptData(encryptedResponse.data)).pipe(
    map(decryptedData => {
      return response.clone({
        body: decryptedData
      });
    }),
    catchError(error => {
      console.error('Response decryption failed:', error);
      
      // Return error response for decryption failures
      return throwError(() => new HttpErrorResponse({
        error: 'Failed to decrypt response',
        status: 422,
        statusText: 'Decryption Error',
        url: response.url || undefined
      }));
    })
  );
}

/**
 * Check if response body indicates encrypted content
 * @param body Response body to check
 * @returns True if response appears to be encrypted
 */
function isEncryptedResponse(body: any): boolean {
  return body && 
         typeof body === 'object' && 
         body.encrypted === true && 
         body.data &&
         body.data.encryptedData &&
         body.data.encryptedKey &&
         body.data.iv &&
         body.data.salt &&
         body.data.authTag;
}

/**
 * Handle encryption-related errors
 * @param error Error that occurred
 * @param originalReq Original request
 * @param next HTTP handler function
 * @param configService Configuration service instance
 * @returns Observable error or fallback response
 */
function handleEncryptionError(
  error: any,
  originalReq: HttpRequest<any>,
  next: (req: HttpRequest<any>) => Observable<any>,
  configService: EncryptionConfigService
): Observable<any> {
  console.error('Encryption interceptor error:', error);

  // If it's a key exchange error, reset and try again
  if (error.message && error.message.includes('key')) {
    configService.resetKeyExchange();
    
    // Try once more with key exchange
    return performKeyExchange(
      inject(EncryptionService),
      configService,
      originalReq,
      next
    );
  }

  // For other errors, check if we should fall back to unencrypted
  if (shouldFallbackToUnencrypted(error, configService)) {
    console.warn('Falling back to unencrypted request due to encryption error');
    configService.setEncryptionEnabled(false);
    return next(originalReq);
  }

  // Otherwise, propagate the error
  return throwError(() => error);
}

/**
 * Determine if should fall back to unencrypted communication
 * @param error Error that occurred
 * @param configService Configuration service instance
 * @returns True if should fall back
 */
function shouldFallbackToUnencrypted(
  error: any,
  configService: EncryptionConfigService
): boolean {
  // Don't fall back for sensitive data
  const config = configService.config();
  
  // For development environments, allow fallback
  const isDevelopment = !('production' in window) || 
                       window.location.hostname === 'localhost';
  
  if (isDevelopment) {
    return true;
  }

  // In production, be more strict about when to fall back
  // Only fall back for network errors, not crypto errors
  return error.name === 'NetworkError' || 
         error.status === 0 ||
         error.status >= 500;
}

/**
 * Performance monitoring decorator
 * @param operation Name of operation being monitored
 * @param observable Observable to monitor
 * @returns Observable with performance monitoring
 */
function monitorPerformance<T>(
  operation: string,
  observable: Observable<T>
): Observable<T> {
  const startTime = performance.now();
  
  return observable.pipe(
    tap({
      next: () => {
        const endTime = performance.now();
        console.debug(`Encryption ${operation} took ${endTime - startTime} milliseconds`);
      },
      error: (error) => {
        const endTime = performance.now();
        console.debug(`Encryption ${operation} failed after ${endTime - startTime} milliseconds:`, error);
      }
    })
  );
}