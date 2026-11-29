import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const login = inject(Router).parseUrl('/login');
  if (!auth.browser) return false;
  if (!auth.token()) return login;
  return auth.currentUser().pipe(
    map(({ user }) => {
      if (user.role === 'admin') return true;
      auth.clear();
      auth.notice.set('Administrator access is required.');
      return login;
    }),
    catchError(() => {
      if (!auth.notice()) auth.notice.set('Unable to verify your session. Please sign in again.');
      return of(login);
    })
  );
};
