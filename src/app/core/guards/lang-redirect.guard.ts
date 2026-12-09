import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, RedirectFunction, Router } from '@angular/router';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

export const langRedirect: RedirectFunction = () => {
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);
  const savedLang = isPlatformBrowser(platformId)
    ? localStorage.getItem('language')
    : 'ar';
  return router.createUrlTree(['/', normalizeLanguage(savedLang), 'home']);
};

export const langRedirectGuard: CanActivateFn = () => {
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);
  const savedLang = isPlatformBrowser(platformId)
    ? localStorage.getItem('language')
    : 'ar';
  return router.createUrlTree(['/', normalizeLanguage(savedLang), 'home']);
};
