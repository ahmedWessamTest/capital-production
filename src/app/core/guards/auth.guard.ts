import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { LanguageService } from '../services/language.service';
import { AlertService } from '../shared/alert/alert.service';
import { isPlatformBrowser } from '@angular/common';
import { AuthStorageService } from '../services/auth/auth-storage.service';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const languageService = inject(LanguageService);
  const alertService = inject(AlertService);
  const authStorage = inject(AuthStorageService);
  const platformId = inject(PLATFORM_ID);

  if (isPlatformBrowser(platformId)) {
    if (authStorage.isAuthenticated()) {
      return true;
    }
  }

  return languageService.currentLanguage$.pipe(
    map((lang) => {
      if (isPlatformBrowser(platformId)) {
        alertService.showNotification({
          imagePath: '/images/common/unauth.webp',
          translationKeys: {
            title: 'unauth',
          },
        });
      }
      return router.createUrlTree(['/', normalizeLanguage(lang), 'login']);
    })
  );
};
