import { isPlatformBrowser } from '@angular/common';
import {
  PLATFORM_ID,
  Pipe,
  PipeTransform,
  SecurityContext,
  inject,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import DOMPurify from 'dompurify';

@Pipe({
  name: 'filterHtml',

})
export class FilterHtmlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly allowedTags: string[] = [
    'p',
    'div',
    'span',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'ul',
    'ol',
    'li',
    'a',
    'img',
    'table',
    'thead',
    'tbody',
    'tr',
    'td',
    'th',
    'br',
  ];

  private readonly tagsToReplace: string[] = [
    'div',
    'section',
    'article',
    'header',
    'footer',
  ];

  private readonly tagsToUnwrap: string[] = [
    'strong',
    'b',
    'em',
    'i',
    'u',
    'strike',
    'code',
    'pre',
  ];

  private readonly allowedAttributes: string[] = [
    'src',
    'alt',
    'width',
    'height',
    'href',
    'title',
    'target',
    'rel',
    'class',
  ];

  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }

    const normalizedHtml = this.normalizeStructure(value);
    const purified = this.isBrowser
      ? DOMPurify.sanitize(normalizedHtml, {
        ALLOWED_TAGS: this.allowedTags,
        ALLOWED_ATTR: this.allowedAttributes,
        ALLOW_DATA_ATTR: false,
      })
      : normalizedHtml;

    return this.sanitizer.sanitize(SecurityContext.HTML, purified) || '';
  }

  private normalizeStructure(html: string): string {
    let processed = html.replace(/<!--[\s\S]*?-->/g, '');

    for (const tag of this.tagsToReplace) {
      const openRegex = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
      const closeRegex = new RegExp(`<\\/${tag}>`, 'gi');
      processed = processed.replace(openRegex, '<p>');
      processed = processed.replace(closeRegex, '</p>');
    }

    for (const tag of this.tagsToUnwrap) {
      const openRegex = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
      const closeRegex = new RegExp(`<\\/${tag}>`, 'gi');
      processed = processed.replace(openRegex, '');
      processed = processed.replace(closeRegex, '');
    }

    processed = this.ensureClosedTags(processed);
    return `<div class="safe-html-wrapper">${processed}</div>`;
  }

  private ensureClosedTags(html: string): string {
    let processedHtml = html;
    const openCount = (processedHtml.match(/<p\b[^>]*>/gi) || []).length;
    let closeCount = (processedHtml.match(/<\/p>/gi) || []).length;

    while (openCount > closeCount) {
      processedHtml += '</p>';
      closeCount++;
    }

    return processedHtml;
  }
}
