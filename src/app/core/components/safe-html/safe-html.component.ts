import { Component, Input, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { FilterHtmlPipe } from '@core/pipes/filter-html.pipe';

@Component({
  selector: 'app-safe-html',

  imports: [FilterHtmlPipe],
  template: `
    <div
      class="safe-html-content prose max-w-none"
      [innerHTML]="htmlContent | filterHtml"
    ></div>
  `,
  styles: `
    :host {
      display: contents;
    }
    .safe-html-content {
      display: contents;
    }
  `,
  host: {
    ngSkipHydration: 'true',
  },
})
export class SafeHtmlComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private _content = '';
  htmlContent = '';

  @Input() trusted = false;

  @Input() set content(value: string) {
    this._content = value || '';
    this.htmlContent =
      this.sanitizer.sanitize(SecurityContext.HTML, this._content) || '';
  }

  get content(): string {
    return this._content;
  }
}
