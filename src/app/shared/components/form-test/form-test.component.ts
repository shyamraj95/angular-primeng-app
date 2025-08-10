/**
 * Form Test Component
 * 
 * A test component to verify form input alignment and styling
 * across different PrimeNG components. Used for development testing.
 */
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';

@Component({
  selector: 'app-form-test',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonDirective, InputText, Password],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-test-container">
      <div class="form-test-card">
        <h2>Form Alignment Test</h2>
        <p>Test component to verify input field alignment and styling.</p>
        
        <form class="test-form">
          <!-- Email Field -->
          <div class="form-field">
            <label for="test-email">Email Address</label>
            <input
              pInputText
              id="test-email"
              name="test-email"
              type="email"
              placeholder="Enter your email address"
              [ngModel]="testData().email"
              (ngModelChange)="updateTestData('email', $event)"
              class="w-full" />
          </div>

          <!-- Password Field -->
          <div class="form-field">
            <label for="test-password">Password</label>
            <p-password
              id="test-password"
              name="test-password"
              placeholder="Enter your password"
              [ngModel]="testData().password"
              (ngModelChange)="updateTestData('password', $event)"
              [toggleMask]="true"
              [feedback]="false"
              [weakLabel]="''"
              [mediumLabel]="''"
              [strongLabel]="''"
              inputStyleClass="password-input"
              styleClass="password-field w-full">
            </p-password>
          </div>

          <!-- Confirm Password Field -->
          <div class="form-field">
            <label for="test-confirm-password">Confirm Password</label>
            <p-password
              id="test-confirm-password"
              name="test-confirm-password"
              placeholder="Confirm your password"
              [ngModel]="testData().confirmPassword"
              (ngModelChange)="updateTestData('confirmPassword', $event)"
              [toggleMask]="true"
              [feedback]="false"
              [weakLabel]="''"
              [mediumLabel]="''"
              [strongLabel]="''"
              inputStyleClass="password-input"
              styleClass="password-field w-full">
            </p-password>
          </div>

          <!-- Regular Input for Comparison -->
          <div class="form-field">
            <label for="test-name">Full Name</label>
            <input
              pInputText
              id="test-name"
              name="test-name"
              type="text"
              placeholder="Enter your full name"
              [ngModel]="testData().name"
              (ngModelChange)="updateTestData('name', $event)"
              class="w-full" />
          </div>

          <!-- Submit Button -->
          <div class="form-actions">
            <button
              pButton
              type="submit"
              label="Test Submit"
              icon="pi pi-check"
              class="w-full">
            </button>
          </div>
        </form>

        <!-- Alignment Info -->
        <div class="alignment-info">
          <h3>Alignment Check</h3>
          <ul>
            <li>✅ All input fields should have the same height</li>
            <li>✅ Password toggle icons should be properly aligned</li>
            <li>✅ Labels should be consistent</li>
            <li>✅ Focus states should match</li>
            <li>✅ Placeholder text should align</li>
          </ul>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .form-test-container {
      padding: 2rem;
      background: var(--surface-ground);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .form-test-card {
      background: var(--surface-card);
      border-radius: var(--border-radius);
      box-shadow: var(--shadow-2);
      padding: 2rem;
      width: 100%;
      max-width: 500px;
    }

    .form-test-card h2 {
      color: var(--text-color);
      margin: 0 0 1rem 0;
      font-size: 1.5rem;
    }

    .form-test-card p {
      color: var(--text-color-secondary);
      margin: 0 0 2rem 0;
    }

    .test-form {
      margin-bottom: 2rem;
    }

    .form-actions {
      margin-top: 2rem;
    }

    .alignment-info {
      border-top: 1px solid var(--surface-border);
      padding-top: 2rem;
    }

    .alignment-info h3 {
      color: var(--text-color);
      margin: 0 0 1rem 0;
      font-size: 1.125rem;
    }

    .alignment-info ul {
      margin: 0;
      padding-left: 1.5rem;
      color: var(--text-color-secondary);
    }

    .alignment-info li {
      margin-bottom: 0.5rem;
      font-size: 0.875rem;
    }

    @media (max-width: 600px) {
      .form-test-container {
        padding: 1rem;
      }

      .form-test-card {
        padding: 1.5rem;
      }
    }
  `]
})
export class FormTestComponent {
  readonly testData = signal({
    email: '',
    password: '',
    confirmPassword: '',
    name: ''
  });

  updateTestData(field: keyof ReturnType<typeof this.testData>, value: string): void {
    this.testData.update(data => ({ ...data, [field]: value }));
  }
}