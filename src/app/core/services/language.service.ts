import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { DOCUMENT, PlatformLocation, isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly platformLocation = inject(PlatformLocation);
  private readonly document = inject(DOCUMENT);
  private readonly _currentLanguage = signal<'ar' | 'en'>(this.getInitialLanguage());
  readonly currentLanguage = this._currentLanguage.asReadonly();
  readonly isRtl = computed(() => this._currentLanguage() === 'ar');
  public currentLanguage$ = toObservable(this._currentLanguage);

  constructor(
    private translate: TranslateService,
    private router: Router,
    private route: ActivatedRoute,
    private title: Title,
    private spinner: NgxSpinnerService
  ) {
    this.handleRouterEvents();
  }

  private getInitialLanguage(): 'ar' | 'en' {
    const segment = (this.platformLocation.pathname || '').split('/')[1];
    if (segment === 'ar' || segment === 'en') {
      return segment;
    }
    return this.getSavedOrDefaultLang();
  }

  private handleRouterEvents(): void {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        const url = this.router.url;
        const segments = url.split('/');
        const rawSegment = segments[1];

        if (rawSegment && rawSegment !== 'ar' && rawSegment !== 'en') {
          const fallbackLang = this.getSavedOrDefaultLang();
          this.router.navigate(['/', fallbackLang, 'home'], {
            replaceUrl: true,
          });
          return;
        }

        const routeLang = normalizeLanguage(rawSegment || 'ar');
        this.setLanguage(routeLang);

        let currentRoute = this.route.root;
        while (currentRoute.firstChild) {
          currentRoute = currentRoute.firstChild;
        }
        const titleKey = currentRoute.snapshot.data['titleKey'];
        if (titleKey) {
          this.translate.get(titleKey).subscribe((translatedTitle) => {
            if (typeof translatedTitle === 'string') {
              this.title.setTitle(translatedTitle.toUpperCase());
            }
          });
        }
      });
  }

  private getSavedOrDefaultLang(): 'ar' | 'en' {
    if (isPlatformBrowser(this.platformId)) {
      return normalizeLanguage(localStorage.getItem('language'));
    }
    return 'ar';
  }

  setLanguage(lang: string): void {
    const safeLang = normalizeLanguage(lang);

    if (this.translate.currentLang() !== safeLang) {
      if (isPlatformBrowser(this.platformId)) {
        this.spinner.show('spinner');
      }
      this.translate.use(safeLang).subscribe(() => {
        this._currentLanguage.set(safeLang);
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem('language', safeLang);
          this.spinner.hide('spinner');
        }
        this.setDocumentDirection(safeLang);
      });
    } else {
      this._currentLanguage.set(safeLang);
      this.setDocumentDirection(safeLang);
    }
  }

  private setDocumentDirection(lang: 'ar' | 'en'): void {
    const direction = lang === 'ar' ? 'rtl' : 'ltr';
    if (this.document?.documentElement) {
      this.document.documentElement.setAttribute('dir', direction);
      this.document.documentElement.setAttribute('lang', lang);
    }
    if (this.document?.body) {
      this.document.body.setAttribute('dir', direction);
    }
  }

  getCurrentLanguage(): 'ar' | 'en' {
    return this._currentLanguage();
  }

  isRTL(): boolean {
    return this.getCurrentLanguage() === 'ar';
  }

  changeLanguage(lang: string, currentUrl: string): void {
    const safeLang = normalizeLanguage(lang);
    if (isPlatformBrowser(this.platformId)) {
      this.spinner.show('spinner');
    }
    const segments = currentUrl.split('/');
    if (segments.length > 1) {
      segments[1] = safeLang;
      if (
        segments.includes('blog') ||
        segments.includes('english-blogs') ||
        segments.includes('arabic-blogs')
      ) {
        segments.splice(2);
        segments.push(safeLang === 'en' ? 'english-blogs' : 'arabic-blogs');
      }
    } else {
      segments.push(
        safeLang,
        safeLang === 'en' ? 'english-blogs' : 'arabic-blogs'
      );
    }
    this.router.navigateByUrl(segments.join('/'));
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        this.spinner.hide('spinner');
      }, 1500);
    }
  }
}
