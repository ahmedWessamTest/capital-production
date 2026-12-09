import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/services/auth/auth.service';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

export const setPasswordGuardGuard: CanActivateFn = () => {
  const platformId = inject(PLATFORM_ID);
  const router = inject(Router);
  const authService = inject(AuthService);

  if (isPlatformBrowser(platformId)) {
    const isPassword = localStorage.getItem('isPassword');
    if (isPassword === 'true') {
      const lang = normalizeLanguage(localStorage.getItem('language'));
      authService.logout();
      return router.createUrlTree(['/', lang, 'login']);
    }
  }
  return true;
};
