import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from './auth.store';
import { authInterceptor } from './auth.interceptor';

describe('AuthStore + authInterceptor', () => {
  let store: AuthStore;
  let http: HttpTestingController;
  let client: HttpClient;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    store = TestBed.inject(AuthStore);
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });

  afterEach(() => http.verify());

  async function login(role: 'admin' | 'manager' | 'viewer' = 'manager') {
    const pending = store.login('m@x.dev', 'password123');
    http.expectOne('/api/auth/login').flush({
      accessToken: 'jwt-token',
      user: { id: '1', email: 'm@x.dev', name: 'M', role },
    });
    await pending;
  }

  it('stores the session after login', async () => {
    expect(store.isAuthenticated()).toBe(false);
    await login();
    expect(store.isAuthenticated()).toBe(true);
    expect(store.user()?.role).toBe('manager');
    expect(sessionStorage.getItem('opspulse.session')).toContain('jwt-token');
  });

  it('treats admin as having every role', async () => {
    await login('admin');
    expect(store.hasRole('manager')).toBe(true);
  });

  it('does not grant manager rights to viewers', async () => {
    await login('viewer');
    expect(store.hasRole('manager')).toBe(false);
  });

  it('attaches the bearer token to requests', async () => {
    await login();
    client.get('/api/orders').subscribe();
    const req = http.expectOne('/api/orders');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    req.flush({});
  });

  it('logs out and redirects on 401', async () => {
    await login();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const result = firstValueFrom(client.get('/api/orders')).catch((e: unknown) => e);
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    await result;
    expect(store.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
