import { Injectable, TransferState, inject, makeStateKey } from '@angular/core';
import { TranslateLoader, TranslationObject } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { Observable, of } from 'rxjs';

export const SUPPORTED_LANGUAGES = ['ar', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export function normalizeLanguage(lang: string | null | undefined): SupportedLanguage {
  return lang === 'en' ? 'en' : 'ar';
}

export function getTranslationStateKey(lang: SupportedLanguage) {
  return makeStateKey<TranslationObject>(`ngx-translate-${lang}`);
}

@Injectable({ providedIn: 'root' })
export class BrowserTranslateLoader implements TranslateLoader {
  private readonly transferState = inject(TransferState);
  private readonly httpLoader = inject(TranslateHttpLoader);

  getTranslation(lang: string): Observable<TranslationObject> {
    const safeLang = normalizeLanguage(lang);
    const key = getTranslationStateKey(safeLang);
    const transferred = this.transferState.get(key, null);

    if (transferred) {
      this.transferState.remove(key);
      return of(transferred);
    }

    return this.httpLoader.getTranslation(safeLang);
  }
}
