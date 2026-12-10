import { TranslatePipe } from '@ngx-translate/core';
import { Component, ChangeDetectionStrategy, inject, input, viewChild, signal, computed, effect } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CarouselComponent, CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { HeadingComponent } from '@core/shared/heading/heading.component';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-clients',
  imports: [CarouselModule, HeadingComponent, TranslatePipe],
  templateUrl: './clients.component.html',
  styleUrls: ['./clients.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientsComponent {
  private readonly languageService = inject(LanguageService);

  readonly owlCarousel = viewChild<CarouselComponent>('owlCarousel');
  readonly clients = input<{ name: string; image: string; alt: string }[]>([]);

  private readonly currentLanguage = toSignal(this.languageService.currentLanguage$, {
    initialValue: this.languageService.getCurrentLanguage() || 'en'
  });

  readonly isRtl = computed(() => this.currentLanguage() === 'ar');
  readonly isImageLoaded = signal<Record<string, boolean>>({});

  readonly clientsList = computed<{ name: string; image: string; alt: string }[]>(() => {
    const inputClients = this.clients();
    return inputClients.length > 0
      ? inputClients
      : [{ name: 'Client 2', image: '/assets/clients/6.png', alt: 'Client 2 Company Logo' }];
  });

  private readonly baseOptions: OwlOptions = {
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    margin: 5,
    navSpeed: 700,
    smartSpeed: 700,
    autoWidth: false,
    navText: ['<', '>'],
    center: true,
    nav: false,
    rtl: false,
    skip_validateItems: true,
    responsive: {
      0: { items: 1 },
      400: { items: 3 },
      600: { items: 5 },
      900: { items: 7 }
    }
  };

  readonly customOptions = computed<OwlOptions>(() => ({
    ...this.baseOptions,
    rtl: this.isRtl()
  }));

  constructor() {
    let prevRtl: boolean | undefined;
    effect(() => {
      const rtl = this.isRtl();
      const carousel = this.owlCarousel();
      const list = this.clientsList();
      if (prevRtl === undefined) {
        prevRtl = rtl;
        return;
      }
      if (prevRtl !== rtl && carousel && list.length > 0) {
        prevRtl = rtl;
        carousel.to(list[0].name);
      }
    });

    effect(() => {
      const list = this.clientsList();
      this.isImageLoaded.update(current => {
        const next: Record<string, boolean> = {};
        for (const client of list) {
          next[client.name] = current[client.name] ?? false;
        }
        return next;
      });
    });
  }

  onImageLoad(clientName: string): void {
    this.isImageLoaded.update(current => ({ ...current, [clientName]: true }));
  }

  prev(): void {
    this.owlCarousel()?.prev();
  }

  next(): void {
    this.owlCarousel()?.next();
  }

  onImageError(clientName: string, event: Event): void {
    const target = event.target as HTMLImageElement;
    target.src = 'logo.webp';
    this.isImageLoaded.update(current => ({ ...current, [clientName]: true }));
  }
}