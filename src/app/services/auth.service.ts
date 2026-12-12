import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, NgZone, PLATFORM_ID, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { apiBaseUrl } from '../../environments/environment';

interface Account {
  publicDemo?: boolean;
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student' | 'instructor';
  profileImage: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly zone = inject(NgZone);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly key = 'skillbridge.admin.token';
  readonly token = signal<string | null>(null);
  readonly user = signal<Account | null>(null);
  readonly notice = signal('');
  private expiration?: ReturnType<typeof setTimeout>;

  constructor() {
    const saved = this.browser && sessionStorage.getItem(this.key);
    if (saved) this.useToken(saved);
  }

  private useToken(token: string) {
    let expires = 0;
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      expires = Number(JSON.parse(atob(payload)).exp) * 1000;
    } catch { /* Corrupt browser session */ }
    if (!Number.isFinite(expires) || expires <= Date.now()) {
      this.clear();
      this.notice.set('Your session expired. Please sign in again.');
      return;
    }
    clearTimeout(this.expiration);
    this.token.set(token);
    sessionStorage.setItem(this.key, token);
    this.expiration = this.zone.runOutsideAngular(() => setTimeout(() => {
      this.zone.run(() => this.logout('Your session expired. Please sign in again.'));
    }, expires - Date.now()));
  }

  login(email: string, password: string, code = '') {
    return this.http.post<{ token: string; user: Account }>(apiBaseUrl + '/auth/login', { email, password, code }).pipe(
      tap(session => {
        this.clear();
        if (session.user.role !== 'admin') throw new HttpErrorResponse({ status: 403 });
        this.useToken(session.token);
        this.user.set(session.user);
        this.notice.set('');
      })
    );
  }

  saveProfile(name: string, email: string) {
    return this.http.patch<{ user: Pick<Account, 'name' | 'email'> }>(apiBaseUrl + '/admin/me', {name, email}).pipe(
      tap(({user}) => this.user.update(current => current && ({ ...current, name: user.name, email: user.email })))
    );
  }

  currentUser() {
    return this.http.get<{ user: Account }>(apiBaseUrl + '/auth/me').pipe(
      tap(({ user }) => this.user.set(user))
    );
  }

  uploadProfileImage(file: File) {
    const id = this.user()?.id;
    if (!id) throw new Error('Sign in to upload a profile image');
    const body = new FormData();
    body.append('image', file);
    return this.http.post<{ user: Account }>(apiBaseUrl + '/users/' + encodeURIComponent(id) + '/profile-image', body)
      .pipe(tap(({ user }) => this.user.set(user)));
  }

  clear() {
    clearTimeout(this.expiration);
    this.token.set(null);
    this.user.set(null);
    if (this.browser) sessionStorage.removeItem(this.key);
  }

  logout(message = '') {
    this.clear();
    this.notice.set(message);
    void this.router.navigateByUrl('/login');
  }
}
