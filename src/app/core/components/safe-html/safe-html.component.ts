import { ChangeDetectionStrategy, Component, SecurityContext, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { FilterHtmlPipe } from '@core/pipes/filter-html.pipe';

@Component({
  selector: 'app-safe-html',
  imports: [FilterHtmlPipe],
  template: `
    <div
      class="safe-html-content prose max-w-none"
      [innerHTML]="htmlContent() | filterHtml"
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SafeHtmlComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly trusted = input<boolean>(false);
  readonly content = input<string>('');
  readonly htmlContent = computed(
    () => this.sanitizer.sanitize(SecurityContext.HTML, this.content() || '') || ''
  );
}
