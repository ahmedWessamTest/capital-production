import { Injectable, TransferState, inject } from '@angular/core';
import { TranslateLoader, TranslationObject } from '@ngx-translate/core';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Observable, of } from 'rxjs';
import {
  getTranslationStateKey,
  normalizeLanguage,
  SupportedLanguage,
} from './translate-browser.loader';

@Injectable({ providedIn: 'root' })
export class ServerTranslateLoader implements TranslateLoader {
  private readonly transferState = inject(TransferState);
  private static readonly cache = new Map<SupportedLanguage, TranslationObject>();

  getTranslation(lang: string): Observable<TranslationObject> {
    const safeLang = normalizeLanguage(lang);
    let translations = ServerTranslateLoader.cache.get(safeLang);

    if (!translations) {
      translations = this.readTranslationFromDisk(safeLang);
      if (Object.keys(translations).length > 0) {
        ServerTranslateLoader.cache.set(safeLang, translations);
      }
    }

    this.transferState.set(getTranslationStateKey(safeLang), translations);
    return of(translations);
  }

  private readTranslationFromDisk(lang: SupportedLanguage): TranslationObject {
    const currentDir = dirname(fileURLToPath(import.meta.url));
    const candidates = [
      resolve(currentDir, '../browser/assets/i18n', `${lang}.json`),
      resolve(currentDir, '../../browser/assets/i18n', `${lang}.json`),
      resolve(process.cwd(), 'dist/e-commerce-rose/browser/assets/i18n', `${lang}.json`),
      resolve(process.cwd(), 'src/assets/i18n', `${lang}.json`),
    ];

    for (const filePath of candidates) {
      if (existsSync(filePath)) {
        try {
          const raw = readFileSync(filePath, 'utf-8');
          return JSON.parse(raw) as TranslationObject;
        } catch {
          return {};
        }
      }
    }

    return {};
  }
}
