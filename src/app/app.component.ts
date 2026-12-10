import { DOCUMENT, PlatformLocation, isPlatformBrowser } from '@angular/common';
import {
  Component,
  OnInit,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import {
  RouterModule,
  Router,
  NavigationEnd,
  ActivatedRoute,
} from '@angular/router';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { AlertComponent } from './core/shared/alert/alert.component';
import { TranslateService } from '@ngx-translate/core';
import { NotificationService } from '@core/services/policies/notification.service';
import { NavbarComponent } from './website-pages/navbar/navbar.component';
import { FooterComponent } from '@core/components/footer/footer.component';
import { Title, Meta } from '@angular/platform-browser';
import { filter, map, mergeMap } from 'rxjs/operators';
import { WhatsappFloatComponent } from './website-pages/floating-whatsapp/floating-whatsapp.component';
import { normalizeLanguage } from '@core/i18n/translate-browser.loader';

@Component({
  selector: 'app-root',
  imports: [
    CarouselModule,
    RouterModule,
    AlertComponent,
    NavbarComponent,
    FooterComponent,
    WhatsappFloatComponent
],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],

})
export class AppComponent implements OnInit {
  title = 'angular-portfolio';
  readonly langChanged = signal<boolean>(false);
  customOptions: OwlOptions = {
    loop: true,
    mouseDrag: false,
    touchDrag: false,
    pullDrag: false,
    dots: false,
    navSpeed: 700,
    navText: ['', ''],
    responsive: {
      0: { items: 1 },
      400: { items: 2 },
      740: { items: 3 },
      940: { items: 4 },
    },
    nav: true,
  };

  activeSlide = 0;
  slides = [1, 2, 3];
  insuranceType: 'car' | 'medical' | 'property' = 'car';

  private readonly document = inject(DOCUMENT);
  private readonly platformLocation = inject(PlatformLocation);
  notificationService = inject(NotificationService);
  private readonly _router = inject(Router);
  private readonly translationService = inject(TranslateService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly platformId = inject(PLATFORM_ID);

  switchLanguage(lang: string) {
    const safeLang = normalizeLanguage(lang);
    this.translationService.use(safeLang);

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('language', safeLang);
    }

    const html = this.document.documentElement;
    if (html) {
      html.lang = safeLang;
      html.dir = safeLang === 'ar' ? 'rtl' : 'ltr';
    }
    if (this.document.body) {
      this.document.body.dir = safeLang === 'ar' ? 'rtl' : 'ltr';
    }
  }

  ngOnInit() {
    const rawPath = this.platformLocation.pathname || this._router.url || '';
    const urlSegment = rawPath.split('/')[1];
    const urlLang =
      urlSegment === 'ar' || urlSegment === 'en' ? urlSegment : null;

    if (isPlatformBrowser(this.platformId)) {
      const savedLang = normalizeLanguage(
        urlLang || localStorage.getItem('language') || 'ar'
      );
      this.switchLanguage(savedLang);
      this.langChanged.set(true);

      this._router.events
        .pipe(filter((event) => event instanceof NavigationEnd))
        .subscribe(() => {
          window.scrollTo(0, 0);
        });
    } else {
      const serverLang = normalizeLanguage(urlLang || 'ar');
      this.switchLanguage(serverLang);
      this.langChanged.set(true);
    }

    this._router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map(() => this.activatedRoute),
        map((route) => {
          while (route.firstChild) route = route.firstChild;
          return route;
        }),
        mergeMap((route) => route.data)
      )
      .subscribe((data) => {
        const titleKey = data['title'] || 'ROUTES.HOME.TITLE';
        const descKey = data['description'] || 'ROUTES.HOME.DESCRIPTION';

        this.translationService
          .get(titleKey)
          .subscribe((translatedTitle: string) => {
            if (translatedTitle && translatedTitle !== titleKey) {
              this.titleService.setTitle(translatedTitle);
            }
          });

        this.translationService
          .get(descKey)
          .subscribe((translatedDesc: string) => {
            if (translatedDesc && translatedDesc !== descKey) {
              this.metaService.updateTag({
                name: 'description',
                content: translatedDesc,
              });
            }
          });
      });
  }

  goToSlide(index: number): void {
    this.activeSlide = index;
  }
}
