import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_CONFIG } from '@core/conf/api.config';
import { AuthStorageService } from '@core/services/auth/auth-storage.service';

/**
 * Attaches the Bearer JWT only to requests that target our own API base URL.
 * The token is never sent to third-party origins.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_CONFIG.BASE_URL)) {
    return next(req);
  }

  const token = inject(AuthStorageService).getToken();
  if (!token || req.headers.has('Authorization')) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
  );
};
