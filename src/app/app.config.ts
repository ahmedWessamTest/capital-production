import {
  ApplicationConfig,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import {
  provideTranslateLoader,
  provideTranslateService,
} from '@ngx-translate/core';
import {
  provideTranslateHttpLoader,
  TranslateHttpLoader,
} from '@ngx-translate/http-loader';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';

import { routes } from './app.routes';
import { authInterceptor } from '@core/interceptor/auth.interceptor';
import { errorInterceptor } from '@core/interceptor/error.interceptor';
import { API_CONFIG } from '@core/conf/api.config';
import { BrowserTranslateLoader } from '@core/i18n/translate-browser.loader';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withViewTransitions(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' })
    ),
    provideClientHydration(
      withEventReplay(),
      withHttpTransferCacheOptions({
        includeNonCacheableRequests: true,
        filter: (req) =>
          !req.url.includes('/app-profile/') &&
          // !req.url.includes('/getHomeData') &&
          !req.url.includes('/files/') &&
          !req.url.includes('/getNotificationLog') &&
          !req.url.includes('/auth/'),
      })
    ),
    provideAnimations(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, errorInterceptor])),
    provideFirebaseApp(() => initializeApp(API_CONFIG.firebaseConfig)),
    provideAuth(() => getAuth()),
    TranslateHttpLoader,
    ...provideTranslateHttpLoader({
      prefix: '/assets/i18n/',
      suffix: '.json',
    }),
    provideTranslateService({
      langs: ['ar', 'en'],
      fallbackLang: 'ar',
      loader: provideTranslateLoader(BrowserTranslateLoader),
    }),
  ],
};
