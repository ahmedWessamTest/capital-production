import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { LanguageService } from '../services/language.service';
import { isPlatformBrowser } from '@angular/common';
import { AuthStorageService } from '@core/services/auth/auth-storage.service';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

export const publicGuard: CanActivateFn = () => {
  const router = inject(Router);
  const languageService = inject(LanguageService);
  const platformId = inject(PLATFORM_ID);
  const authStorage = inject(AuthStorageService);

  if (isPlatformBrowser(platformId) && authStorage.isAuthenticated()) {
    return languageService.currentLanguage$.pipe(
      map((lang) => router.createUrlTree(['/', normalizeLanguage(lang), 'home']))
    );
  }

  return true;
};
