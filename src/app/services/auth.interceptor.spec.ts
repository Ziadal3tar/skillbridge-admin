import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { apiBaseUrl } from '../../environments/environment';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('SkillBridge bearer interceptor', () => {
  const session = { token: signal('test-token'), notice: signal(''), logout: jasmine.createSpy('logout') };
  let client: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    session.notice.set('');
    session.logout.calls.reset();
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
      { provide: AuthService, useValue: session }
    ] });
    client = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());

  it('authenticates API calls and excludes other origins, adjacent paths and login', () => {
    for (const [url, expected] of [
      [apiBaseUrl + '/auth/me', 'Bearer test-token'],
      [apiBaseUrl + '-other/private', null],
      ['https://external.example/api/private', null],
      [apiBaseUrl + '/auth/login', null]
    ] as const) {
      client.get(url).subscribe();
      const request = backend.expectOne(url);
      expect(request.request.headers.get('Authorization')).toBe(expected);
      request.flush({});
    }
  });

  it('keeps a forbidden session and expires an unauthorized session', () => {
    for (const status of [403, 401]) {
      client.get(apiBaseUrl + '/auth/me').subscribe({ error: () => {} });
      backend.expectOne(apiBaseUrl + '/auth/me').flush({}, { status, statusText: 'Denied' });
      if (status === 403) {
        expect(session.logout).not.toHaveBeenCalled();
        expect(session.notice()).toContain('access');
      } else {
        expect(session.logout).toHaveBeenCalled();
      }
    }
  });
});
