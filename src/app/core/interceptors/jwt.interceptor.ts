/**
 * JWT Interceptor
 * 
 * Adds JWT tokens to HTTP requests. Uses localStorage directly
 * to avoid circular dependency with AuthStore.
 */
import { HttpInterceptorFn } from '@angular/common/http';

// Token key constant (shared with AuthStore)
const TOKEN_KEY = 'auth_token';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  // Get token directly from localStorage to avoid circular dependency
  const token = typeof window !== 'undefined' 
    ? localStorage.getItem(TOKEN_KEY)
    : null;

  // Skip adding token to auth endpoints and public endpoints
  if (token && 
      !req.url.includes('/auth/') && 
      !req.url.includes('/public/') &&
      !req.url.includes('/encryption/public-key')) {
    const authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`)
    });
    return next(authReq);
  }

  return next(req);
};