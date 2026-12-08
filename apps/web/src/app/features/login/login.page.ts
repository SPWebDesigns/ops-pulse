import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { email, form, FormField, minLength, required, submit } from '@angular/forms/signals';
import { AuthStore } from '../../core/auth.store';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@opspulse.dev' },
  { role: 'Manager', email: 'manager@opspulse.dev' },
  { role: 'Viewer', email: 'viewer@opspulse.dev' },
];

@Component({
  selector: 'app-login-page',
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly demoAccounts = DEMO_ACCOUNTS;
  protected readonly serverError = signal<string | null>(null);
  protected readonly model = signal({ email: '', password: '' });
  protected readonly loginForm = form(this.model, (f) => {
    required(f.email, { message: 'Email is required' });
    email(f.email, { message: 'Enter a valid email' });
    required(f.password, { message: 'Password is required' });
    minLength(f.password, 8, { message: 'At least 8 characters' });
  });

  protected useDemo(account: string) {
    this.model.set({ email: account, password: 'OpsPulse!2026' });
  }

  protected async onSubmit(event: Event) {
    event.preventDefault();
    this.serverError.set(null);
    await submit(this.loginForm, async (f) => {
      try {
        const { email, password } = f().value();
        await this.auth.login(email, password);
        await this.router.navigateByUrl('/');
      } catch (err) {
        const status = err instanceof HttpErrorResponse ? err.status : 0;
        this.serverError.set(
          status === 401
            ? 'Invalid email or password'
            : status === 429
              ? 'Too many attempts. Wait a minute and try again.'
              : 'Could not reach the server. Try again.',
        );
      }
      return undefined;
    });
  }
}
