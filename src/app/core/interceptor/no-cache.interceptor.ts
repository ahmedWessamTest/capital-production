import { isPlatformBrowser } from '@angular/common';
import {
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';

export const noCacheInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  if (
    isBrowser &&
    req.method === 'GET' &&
    !req.url.includes('/assets/') &&
    !req.url.endsWith('.json')
  ) {
    const noCacheReq = req.clone({
      setParams: {
        v: Date.now().toString(),
      },
    });
    return next(noCacheReq);
  }

  return next(req);
};
