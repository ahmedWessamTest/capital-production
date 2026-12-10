import { Component, RESPONSE_INIT, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './not-found.component.html',
})
export class NotFoundComponent {
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });
  private readonly translate = inject(TranslateService);

  constructor() {
    if (this.responseInit) {
      this.responseInit.status = 404;
      this.responseInit.statusText = 'Not Found';
    }
  }

  get currentLang(): string {
    return normalizeLanguage(this.translate.getCurrentLang() || this.translate.getFallbackLang());
  }
}
