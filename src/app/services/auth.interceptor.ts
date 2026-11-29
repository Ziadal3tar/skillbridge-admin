import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { apiBaseUrl } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const base = new URL(apiBaseUrl);
  const url = new URL(request.url, inject(DOCUMENT).baseURI || base.origin);
  const path = base.pathname.replace(/\/$/, '');
  if (url.origin !== base.origin || !(url.pathname === path || url.pathname.startsWith(path + '/'))) {
    return next(request);
  }
  const auth = inject(AuthService);
  const token = auth.token();
  if (!token || [path + '/auth/login', path + '/auth/register'].includes(url.pathname)) return next(request);
  return next(request.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    catchError((err: HttpErrorResponse) => {
      if (token === auth.token()) {
        if (err.status === 401) auth.logout('Your session expired. Please sign in again.');
        if (err.status === 403) auth.notice.set('Your account does not have access to this action.');
      }
      return throwError(() => err);
    })
  );
};
