# Angular 20 PrimeNG App - Installation Guide

## Issues Fixed in This Build

✅ **Completely removed zone.js** - From package.json AND angular.json polyfills
✅ **Latest PrimeNG 20.0.1** - Using the newest version compatible with Angular 20
✅ **Latest Angular CDK 20.1.5** - Fully compatible versions
✅ **Signal-based architecture** - All state management uses Angular signals
✅ **Fixed PrimeNG 20 imports** - Updated to use modules and ButtonDirective
✅ **Fixed CSS imports** - Updated to new PrimeNG 20 theme structure
✅ **Fixed Angular 20 API** - Updated to provideZonelessChangeDetection

## Installation Steps

### 1. Fix npm cache permissions and clear cache
```bash
# Fix permissions
sudo chown -R $(whoami) ~/.npm

# OR completely remove npm cache if permissions can't be fixed
sudo rm -rf ~/.npm
```

### 2. Clear any existing node_modules
```bash
rm -rf node_modules package-lock.json
```

### 3. Install dependencies with latest versions
```bash
npm install --legacy-peer-deps --force
```

### 4. Alternative installation (step by step)
```bash
# Install core Angular dependencies first  
npm install @angular/animations@^20.0.0 @angular/common@^20.0.0 @angular/core@^20.0.0 @angular/forms@^20.0.0 @angular/platform-browser@^20.0.0 @angular/router@^20.0.0 --legacy-peer-deps

# Install latest UI libraries
npm install primeng@^20.0.1 primeicons@^7.0.0 @angular/cdk@^20.1.5 --legacy-peer-deps

# Install OAuth library  
npm install angular-oauth2-oidc@^15.0.1 --legacy-peer-deps

# Install remaining dependencies
npm install rxjs@~7.8.0 tslib@^2.3.0 --legacy-peer-deps
```

### 5. Start development server
```bash
ng serve
```

## Configuration Required

### OAuth Setup
Update the OAuth configuration in `src/app/core/services/auth.store.ts`:
```typescript
this.oauthService.configure({
  issuer: 'https://your-oauth-server.com',
  clientId: 'your-client-id',
  responseType: 'code',
  scope: 'openid profile email',
  usePkce: true,
  dummyClientSecret: 'your-client-secret' // For DPoP
});
```

### API Endpoints
Ensure your backend provides these endpoints:
- `POST /api/auth/login` - Returns `{token, userId}`
- `GET /api/users/:id` - Returns user profile
- `GET /api/users/:id/settings` - Returns user UI settings
- `PATCH /api/users/:id/settings` - Updates user UI settings

## Features Included

- ✅ **Zoneless Architecture** - No zone.js dependency
- ✅ **Signal-based State Management** - AuthStore and ThemeService
- ✅ **PrimeNG 17+ Components** - Modern UI components
- ✅ **OAuth DPoP/PKCE** - Secure authentication
- ✅ **Theme Customization** - Live theme switching
- ✅ **Responsive Design** - Mobile-friendly sidebar
- ✅ **HTTP Interceptors** - JWT, Error, Loading
- ✅ **Route Guards** - Functional guards with inject()

## Troubleshooting

### Version Conflicts
The app uses these specific versions to ensure compatibility:
- Angular 20.x (latest)
- **PrimeNG 20.0.1** (latest, fully compatible with Angular 20)
- **Angular CDK 20.1.5** (latest, matching Angular version)
- angular-oauth2-oidc 15.x (stable version)

### Peer Dependency Warnings
It's normal to see peer dependency warnings. Use `--legacy-peer-deps` flag to resolve most issues.

### Cache Issues
If installation fails, run:
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

## Project Structure

```
src/app/
├── core/
│   ├── guards/          # Functional route guards
│   ├── interceptors/    # HTTP interceptors
│   └── services/        # AuthStore, ThemeService, LoadingService
├── shared/
│   ├── components/      # SettingsPanel, Unauthorized
│   └── modules/         # SharedPrimeNgModule
├── layout/
│   └── components/      # MainLayout, Sidebar
└── features/
    ├── auth/           # Login component
    └── dashboard/      # Dashboard component
```

## Next Steps

1. Configure OAuth provider details
2. Set up backend API endpoints
3. Customize theme colors and settings
4. Add your business logic and components

The application is ready to run with all modern Angular 20 features!