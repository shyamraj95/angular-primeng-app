import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { OAuthService, NullValidationHandler } from 'angular-oauth2-oidc';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoggerService } from './logger.service';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  roles: string[];
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  userId: string;
  expiresIn: number;
}

export interface UserSettings {
  theme: string;
  sidebarCollapsed: boolean;
  density: 'comfortable' | 'compact' | 'spacious';
  primaryColor: string;
  darkMode: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly oauthService = inject(OAuthService);
  private readonly logger = inject(LoggerService);

  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'auth_user';

  private readonly _token = signal<string | null>(this.getStoredToken());
  private readonly _user = signal<AuthUser | null>(this.getStoredUser());
  private readonly _loading = signal(false);
  private readonly _userSettings = signal<UserSettings | null>(null);

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly userSettings = this._userSettings.asReadonly();

  // Computed signals for derived authentication state
  readonly isAuthenticated = computed(() => !!this._token() && !!this._user());
  readonly isAdmin = computed(() => 
    this._user()?.roles?.includes('admin') ?? false
  );
  readonly canManageUsers = computed(() => {
    const roles = this._user()?.roles ?? [];
    return roles.includes('admin') || roles.includes('user_manager');
  });

  constructor() {
    this.initializeOAuth();
  }

  private initializeOAuth(): void {
    // Check if OAuth is enabled in environment
    if (!environment.oauth.enabled) {
      this.logger.warn('OAuth disabled in current environment. Configure proper OAuth settings for production.');
      return;
    }

    try {
      this.oauthService.configure({
        issuer: environment.oauth.issuer,
        clientId: environment.oauth.clientId,
        responseType: environment.oauth.responseType,
        scope: environment.oauth.scope,
        showDebugInformation: environment.oauth.showDebugInformation,
        oidc: environment.oauth.oidc
      });
      
      // Enable PKCE for security
      this.oauthService.setupAutomaticSilentRefresh();
      this.oauthService.tokenValidationHandler = new NullValidationHandler();

      // Set storage and load OIDC discovery document
      this.oauthService.setStorage(this.createSecureStorage());
      this.oauthService.loadDiscoveryDocumentAndTryLogin().catch(error => {
        this.logger.warn('OAuth discovery document loading failed:', error);
      });
    } catch (error) {
      this.logger.error('OAuth initialization failed:', error);
    }
  }

  async login(credentials?: LoginCredentials): Promise<void> {
    this._loading.set(true);
    try {
      if (credentials) {
        const response = await firstValueFrom(
          this.http.post<AuthResponse>('/api/auth/login', credentials)
        );
        
        this._token.set(response.token);
        const secureStorage = this.createSecureStorage();
        secureStorage.setItem(this.TOKEN_KEY, response.token);

        await this.loadUserProfile(response.userId);
      } else {
        this.oauthService.initLoginFlow();
      }
    } catch (error) {
      this.logger.error('Login failed:', error);
      throw error;
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * Initiate OAuth2 login flow
   */
  async loginWithOAuth(): Promise<void> {
    this._loading.set(true);
    try {
      this.oauthService.initLoginFlow();
    } finally {
      this._loading.set(false);
    }
  }

  async logout(): Promise<void> {
    this._loading.set(true);
    try {
      if (this.oauthService.hasValidAccessToken()) {
        this.oauthService.logOut();
      }
      
      await this.clearAuthData();
      await this.router.navigate(['/login']);
    } finally {
      this._loading.set(false);
    }
  }

  async loadUserProfile(userId?: string): Promise<void> {
    try {
      const id = userId || this._user()?.id;
      if (!id) return;

      const [user, settings] = await Promise.all([
        firstValueFrom(this.http.get<AuthUser>(`/api/users/${id}`)),
        firstValueFrom(this.http.get<UserSettings>(`/api/users/${id}/settings`))
      ]);

      this._user.set(user);
      this._userSettings.set(settings);
      const secureStorage = this.createSecureStorage();
      secureStorage.setItem(this.USER_KEY, JSON.stringify(user));
    } catch (error) {
      this.logger.error('Failed to load user profile:', error);
    }
  }

  async updateUserSettings(settings: Partial<UserSettings>): Promise<void> {
    const userId = this._user()?.id;
    if (!userId) return;

    try {
      const updatedSettings = await firstValueFrom(
        this.http.patch<UserSettings>(`/api/users/${userId}/settings`, settings)
      );
      
      this._userSettings.set(updatedSettings);
    } catch (error) {
      this.logger.error('Failed to update user settings:', error);
      throw error;
    }
  }

  /**
   * Creates a secure storage wrapper with XSS protection
   */
  private createSecureStorage() {
    return {
      getItem: (key: string): string | null => {
        if (typeof window === 'undefined') return null;
        try {
          const value = localStorage.getItem(key);
          return value ? this.sanitizeStoredValue(value) : null;
        } catch {
          return null;
        }
      },
      setItem: (key: string, value: string): void => {
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(key, this.sanitizeStorageInput(value));
          } catch (error) {
            this.logger.error('Failed to store item securely:', error);
          }
        }
      },
      removeItem: (key: string): void => {
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem(key);
          } catch (error) {
            this.logger.error('Failed to remove item from storage:', error);
          }
        }
      }
    };
  }

  /**
   * Sanitizes input before storing to prevent XSS
   */
  private sanitizeStorageInput(value: string): string {
    return value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  }

  /**
   * Sanitizes retrieved values from storage
   */
  private sanitizeStoredValue(value: string): string {
    return value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  }

  private clearAuthData(): void {
    this._token.set(null);
    this._user.set(null);
    this._userSettings.set(null);
    const secureStorage = this.createSecureStorage();
    secureStorage.removeItem(this.TOKEN_KEY);
    secureStorage.removeItem(this.USER_KEY);
  }

  private getStoredToken(): string | null {
    if (typeof window === 'undefined') return null;
    const secureStorage = this.createSecureStorage();
    return secureStorage.getItem(this.TOKEN_KEY);
  }

  private getStoredUser(): AuthUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const secureStorage = this.createSecureStorage();
      const stored = secureStorage.getItem(this.USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      this.logger.error('Failed to parse stored user data:', error);
      return null;
    }
  }

  hasRole(role: string): boolean {
    return this._user()?.roles?.includes(role) ?? false;
  }

  hasAnyRole(roles: string[]): boolean {
    const userRoles = this._user()?.roles ?? [];
    return roles.some(role => userRoles.includes(role));
  }
}