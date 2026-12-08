import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginPage } from './login.page';
import { AuthStore } from '../../core/auth.store';

describe('LoginPage', () => {
  const login = vi.fn<(email: string, password: string) => Promise<void>>();

  beforeEach(() => {
    login.mockReset().mockResolvedValue();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), { provide: AuthStore, useValue: { login } }],
    });
  });

  function setup() {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const form = el.querySelector('form')!;
    return { fixture, el, form };
  }

  it('shows validation errors and does not call the API for an empty form', async () => {
    const { fixture, el, form } = setup();
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(login).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Email is required');
    expect(el.textContent).toContain('Password is required');
  });

  it('fills a demo account and signs in', async () => {
    const { fixture, el, form } = setup();
    const managerBtn = [...el.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Manager',
    )!;
    managerBtn.click();
    await fixture.whenStable();
    expect((el.querySelector('[data-testid="email"]') as HTMLInputElement).value).toBe(
      'manager@opspulse.dev',
    );

    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(login).toHaveBeenCalledWith('manager@opspulse.dev', 'OpsPulse!2026');
  });
});
