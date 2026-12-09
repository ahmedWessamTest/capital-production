import { isPlatformBrowser } from '@angular/common';
import {
  inject,
  Pipe,
  PipeTransform,
  PLATFORM_ID,
  SecurityContext,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import DOMPurify from 'dompurify';

@Pipe({
  name: 'safeHtml',

})
export class SafeHtmlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  transform(value: string | undefined | null): string {
    if (!value) {
      return '';
    }

    let cleaned = value;
    if (this.isBrowser) {
      cleaned = DOMPurify.sanitize(value, {
        USE_PROFILES: { html: true },
        ADD_ATTR: ['target', 'rel'],
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
      });
    }

    return this.sanitizer.sanitize(SecurityContext.HTML, cleaned) || '';
  }
}
