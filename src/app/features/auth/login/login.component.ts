import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { AuthStore, LoginCredentials } from '../../../core/services/auth.store';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonDirective, InputText, Password],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly credentials = signal<LoginCredentials>({
    email: '',
    password: ''
  });

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  async onSubmit(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    
    try {
      await this.authStore.login(this.credentials());
      await this.router.navigate(['/dashboard']);
    } catch (error: any) {
      this.error.set(error.message || 'Login failed');
    } finally {
      this.loading.set(false);
    }
  }

  async loginWithOAuth(): Promise<void> {
    try {
      await this.authStore.loginWithOAuth();
    } catch (error: any) {
      this.error.set(error.message || 'OAuth login failed');
    }
  }

  updateCredentials<K extends keyof LoginCredentials>(
    field: K, 
    value: LoginCredentials[K]
  ): void {
    this.credentials.update(current => ({ ...current, [field]: value }));
  }
}