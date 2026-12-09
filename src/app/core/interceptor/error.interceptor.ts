import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_CONFIG } from '@core/conf/api.config';
import { AuthStorageService } from '@core/services/auth/auth-storage.service';
import { LanguageService } from '@core/services/language.service';

/** Endpoints where a 401 must NOT be treated as a global sign-out. */
const OPTIONAL_AUTH_PATHS = ['app-home/getHomeData'];
/** Auth endpoints where 401 means "wrong credentials", handled by the form. */
const CREDENTIAL_PATHS = ['auth/signin', 'auth/signinGoogle', 'auth/signinApple', 'auth/resetUser'];

export interface ApiErrorInfo {
  status: number;
  retryAfterSeconds?: number;
}

/**
 * Central handling for 401/429. 403/404/422 are left to each caller.
 * Never retries requests (especially POST).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_CONFIG.BASE_URL)) {
    return next(req);
  }

  const storage = inject(AuthStorageService);
  const router = inject(Router);
  const injector = inject(Injector);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        const path = req.url.slice(API_CONFIG.BASE_URL.length);

        if (
          err.status === 401 &&
          storage.getToken() &&
          !OPTIONAL_AUTH_PATHS.some((p) => path.startsWith(p)) &&
          !CREDENTIAL_PATHS.some((p) => path.startsWith(p))
        ) {
          storage.removeToken();
          storage.removeUserData();
          const lang = injector.get(LanguageService);
          router.navigate(['/', lang.getCurrentLanguage(), 'login']);
        }

        if (err.status === 429) {
          const header = err.headers?.get('Retry-After');
          const seconds = header ? parseInt(header, 10) : NaN;
          (err as HttpErrorResponse & { apiInfo?: ApiErrorInfo }).apiInfo = {
            status: 429,
            retryAfterSeconds: Number.isNaN(seconds) ? undefined : seconds,
          };
        }
      }
      return throwError(() => err);
    })
  );
};
