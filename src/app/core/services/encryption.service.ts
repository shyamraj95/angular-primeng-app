/**
 * Encryption Service
 * 
 * Provides hybrid encryption using AES-256-GCM for data encryption
 * and RSA-OAEP for key exchange. Implements secure cryptographic practices:
 * 
 * - AES-256-GCM for symmetric encryption (authenticated encryption)
 * - RSA-OAEP-256 for asymmetric key exchange
 * - Cryptographically secure random IV and salt generation
 * - PBKDF2 for key derivation from passwords
 * - Constant-time operations where possible
 */
import { Injectable } from '@angular/core';

export interface EncryptionResult {
  encryptedData: string;
  encryptedKey: string;
  iv: string;
  salt: string;
  authTag: string;
}

export interface DecryptionParams {
  encryptedData: string;
  encryptedKey: string;
  iv: string;
  salt: string;
  authTag: string;
}

export interface RSAKeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

@Injectable({
  providedIn: 'root'
})
export class EncryptionService {
  private readonly AES_ALGORITHM = 'AES-GCM';
  private readonly AES_KEY_LENGTH = 256;
  private readonly RSA_ALGORITHM = 'RSA-OAEP';
  private readonly RSA_KEY_LENGTH = 2048;
  private readonly RSA_HASH = 'SHA-256';
  private readonly IV_LENGTH = 12; // 96 bits for GCM
  private readonly SALT_LENGTH = 16; // 128 bits
  private readonly PBKDF2_ITERATIONS = 100000;

  private rsaKeyPair: RSAKeyPair | null = null;
  private serverPublicKey: CryptoKey | null = null;

  constructor() {
    this.initializeKeyPair();
  }

  /**
   * Initialize RSA key pair for hybrid encryption
   */
  private async initializeKeyPair(): Promise<void> {
    try {
      const keyPair = await window.crypto.subtle.generateKey(
        {
          name: this.RSA_ALGORITHM,
          modulusLength: this.RSA_KEY_LENGTH,
          publicExponent: new Uint8Array([1, 0, 1]), // 65537
          hash: this.RSA_HASH
        },
        true, // extractable
        ['encrypt', 'decrypt']
      );

      this.rsaKeyPair = keyPair;
    } catch (error) {
      console.error('Failed to initialize RSA key pair:', error);
      throw new Error('Encryption service initialization failed');
    }
  }

  /**
   * Set the server's public key for encrypting symmetric keys
   * @param publicKeyJwk Server's public key in JWK format
   */
  async setServerPublicKey(publicKeyJwk: JsonWebKey): Promise<void> {
    try {
      this.serverPublicKey = await window.crypto.subtle.importKey(
        'jwk',
        publicKeyJwk,
        {
          name: this.RSA_ALGORITHM,
          hash: this.RSA_HASH
        },
        false,
        ['encrypt']
      );
    } catch (error) {
      console.error('Failed to import server public key:', error);
      throw new Error('Invalid server public key');
    }
  }

  /**
   * Get client's public key in JWK format for server key exchange
   * @returns Promise resolving to JWK representation of public key
   */
  async getClientPublicKey(): Promise<JsonWebKey> {
    if (!this.rsaKeyPair) {
      await this.initializeKeyPair();
    }

    return await window.crypto.subtle.exportKey('jwk', this.rsaKeyPair!.publicKey);
  }

  /**
   * Generate cryptographically secure random bytes
   * @param length Number of bytes to generate
   * @returns Uint8Array containing random bytes
   */
  private generateRandomBytes(length: number): Uint8Array {
    return window.crypto.getRandomValues(new Uint8Array(length));
  }

  /**
   * Generate AES key using PBKDF2 for additional security
   * @param password Base password/key material
   * @param salt Random salt for key derivation
   * @returns Promise resolving to AES CryptoKey
   */
  private async generateAESKey(password: Uint8Array, salt: Uint8Array): Promise<CryptoKey> {
    // Import password as key material
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      password,
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    // Derive AES key using PBKDF2
    return await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: this.PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      {
        name: this.AES_ALGORITHM,
        length: this.AES_KEY_LENGTH
      },
      false, // not extractable for security
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt data using hybrid approach (AES + RSA)
   * @param data Data to encrypt (will be JSON stringified)
   * @returns Promise resolving to encryption result
   */
  async encryptData(data: any): Promise<EncryptionResult> {
    if (!this.serverPublicKey) {
      throw new Error('Server public key not set. Call setServerPublicKey() first.');
    }

    try {
      // Convert data to JSON string and then to bytes
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      const dataBytes = new TextEncoder().encode(dataString);

      // Generate random key material, IV, and salt
      const keyMaterial = this.generateRandomBytes(32); // 256 bits
      const iv = this.generateRandomBytes(this.IV_LENGTH);
      const salt = this.generateRandomBytes(this.SALT_LENGTH);

      // Generate AES key from key material and salt
      const aesKey = await this.generateAESKey(keyMaterial, salt);

      // Encrypt data with AES-GCM
      const encryptedBuffer = await window.crypto.subtle.encrypt(
        {
          name: this.AES_ALGORITHM,
          iv: iv
        },
        aesKey,
        dataBytes
      );

      // Extract encrypted data and authentication tag
      const encryptedArray = new Uint8Array(encryptedBuffer);
      const encryptedData = encryptedArray.slice(0, -16); // All but last 16 bytes
      const authTag = encryptedArray.slice(-16); // Last 16 bytes (GCM auth tag)

      // Encrypt the key material with RSA
      const encryptedKeyBuffer = await window.crypto.subtle.encrypt(
        {
          name: this.RSA_ALGORITHM
        },
        this.serverPublicKey,
        keyMaterial
      );

      // Convert all binary data to base64 for transport
      return {
        encryptedData: this.arrayBufferToBase64(encryptedData),
        encryptedKey: this.arrayBufferToBase64(encryptedKeyBuffer),
        iv: this.arrayBufferToBase64(iv),
        salt: this.arrayBufferToBase64(salt),
        authTag: this.arrayBufferToBase64(authTag)
      };
    } catch (error) {
      console.error('Encryption failed:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt data using hybrid approach (AES + RSA)
   * @param params Decryption parameters
   * @returns Promise resolving to decrypted data
   */
  async decryptData(params: DecryptionParams): Promise<any> {
    if (!this.rsaKeyPair) {
      await this.initializeKeyPair();
    }

    try {
      // Convert base64 strings back to binary data
      const encryptedData = this.base64ToArrayBuffer(params.encryptedData);
      const encryptedKey = this.base64ToArrayBuffer(params.encryptedKey);
      const iv = this.base64ToArrayBuffer(params.iv);
      const salt = this.base64ToArrayBuffer(params.salt);
      const authTag = this.base64ToArrayBuffer(params.authTag);

      // Decrypt the AES key material with RSA
      const keyMaterialBuffer = await window.crypto.subtle.decrypt(
        {
          name: this.RSA_ALGORITHM
        },
        this.rsaKeyPair!.privateKey,
        encryptedKey
      );

      const keyMaterial = new Uint8Array(keyMaterialBuffer);

      // Regenerate AES key from decrypted key material and salt
      const aesKey = await this.generateAESKey(keyMaterial, new Uint8Array(salt));

      // Combine encrypted data with auth tag for GCM decryption
      const combinedData = new Uint8Array(encryptedData.byteLength + authTag.byteLength);
      combinedData.set(new Uint8Array(encryptedData));
      combinedData.set(new Uint8Array(authTag), encryptedData.byteLength);

      // Decrypt data with AES-GCM
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        {
          name: this.AES_ALGORITHM,
          iv: new Uint8Array(iv)
        },
        aesKey,
        combinedData
      );

      // Convert decrypted bytes back to string
      const decryptedString = new TextDecoder().decode(decryptedBuffer);

      // Try to parse as JSON, fall back to string if parsing fails
      try {
        return JSON.parse(decryptedString);
      } catch {
        return decryptedString;
      }
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Convert ArrayBuffer to base64 string
   * @param buffer ArrayBuffer to convert
   * @returns Base64 encoded string
   */
  private arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
    const binaryString = Array.from(bytes).map(byte => String.fromCharCode(byte)).join('');
    return btoa(binaryString);
  }

  /**
   * Convert base64 string to ArrayBuffer
   * @param base64 Base64 encoded string
   * @returns ArrayBuffer containing decoded data
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  /**
   * Clear sensitive data from memory (best effort)
   */
  clearKeys(): void {
    this.rsaKeyPair = null;
    this.serverPublicKey = null;
  }

  /**
   * Check if encryption service is ready for use
   * @returns True if service is ready, false otherwise
   */
  isReady(): boolean {
    return this.rsaKeyPair !== null && this.serverPublicKey !== null;
  }
}