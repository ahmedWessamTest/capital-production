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
import { API_CONFIG } from '@core/conf/api.config';
import { noCacheInterceptor } from '@core/interceptor/no-cache.interceptor';
import { BrowserTranslateLoader } from '@core/i18n/translate-browser.loader';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withViewTransitions(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' })
    ),
    provideClientHydration(withEventReplay()),
    provideAnimations(),
    provideHttpClient(withFetch(), withInterceptors([noCacheInterceptor])),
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
