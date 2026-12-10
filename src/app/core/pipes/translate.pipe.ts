import { inject, Pipe, PipeTransform } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { LanguageService } from '@core/services/language.service';

@Pipe({
  name: 'customTranslate',
  // eslint-disable-next-line @angular-eslint/no-pipe-impure -- must re-evaluate when LanguageService signal changes without passing lang to every template call
  pure: false,
})
export class CustomTranslatePipe implements PipeTransform {
  private languageService = inject(LanguageService);
  private readonly currentLang = toSignal(this.languageService.currentLanguage$, {
    initialValue: 'ar',
  });

  transform(input: unknown, property?: string): unknown {
    const langPrefix = this.currentLang() + '_';

    if (Array.isArray(input)) {
      return input.map((item) =>
        this.translateObject(item as Record<string, unknown>, langPrefix, property)
      );
    }

    if (input && typeof input === 'object') {
      return this.translateObject(input as Record<string, unknown>, langPrefix, property);
    }

    return '';
  }

  private translateObject(
    obj: Record<string, unknown>,
    prefix: string,
    property?: string
  ): unknown {
    if (!obj || typeof obj !== 'object') return '';

    if (property) {
      const key = `${prefix}${property}`;
      return obj[key] ?? obj[property] ?? '';
    }

    const result: Record<string, unknown> = {};
    const languagePrefixes = ['ar_', 'en_'];

    for (const [key, value] of Object.entries(obj)) {
      if (key.startsWith(prefix)) {
        // Handle current language prefixed keys
        const cleanKey = key.substring(prefix.length);
        result[cleanKey] = value;
      } else if (
        !languagePrefixes.some((langPrefix) => key.startsWith(langPrefix))
      ) {
        // Include keys that don't have any language prefix
        result[key] = value;
      }
    }
    return result;
  }
}
