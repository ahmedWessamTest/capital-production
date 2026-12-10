import { Component, ChangeDetectionStrategy, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { OwlOptions, CarouselModule, CarouselComponent } from 'ngx-owl-carousel-o';
import { LanguageService } from '../../../core/services/language.service';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-parteners-section',
  imports: [CarouselModule, TranslatePipe],
  templateUrl: './parteners-section.component.html',
  styleUrls: ['./parteners-section.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartenersSectionComponent {
  private readonly languageService = inject(LanguageService);

  readonly owlCarousel = viewChild<CarouselComponent>('owlCarousel');
  readonly partners = input<{ en_name: string; ar_name: string; image: string; alt: string }[]>([]);

  readonly lang = toSignal(this.languageService.currentLanguage$, {
    initialValue: this.languageService.getCurrentLanguage() || 'en'
  });
  readonly isRtl = computed(() => this.lang() === 'ar');
  readonly isLoading = signal(true);

  readonly partnerCategories = computed(() => {
    const inputPartners = this.partners();
    return inputPartners.length > 0
      ? inputPartners
      : [{ en_name: 'Partner 1', ar_name: 'Partner 1', image: '/assets/parteners/1.png', alt: 'Partner 1 Logo' }];
  });

  private readonly baseCarouselOptions: OwlOptions = {
    loop: true,
    nav: false,
    dots: false,
    mouseDrag: true,
    touchDrag: true,
    stagePadding: 20,
    pullDrag: true,
    center: true,
    autoWidth: false,
    smartSpeed: 600,
    margin: 18,
    rtl: false,
    responsive: {
      0: { items: 1 },
      300: { items: 3 },
      400: { items: 4 },
      600: { items: 5 },
      700: { items: 7 }
    }
  };

  readonly carouselOptions = computed<OwlOptions>(() => ({
    ...this.baseCarouselOptions,
    rtl: this.isRtl()
  }));

  constructor() {
    effect(() => {
      const currentPartners = this.partners();
      if (currentPartners.length > 0) {
        this.isLoading.set(false);
      }
    });

    let prevRtl: boolean | undefined;
    effect(() => {
      const rtl = this.isRtl();
      const carousel = this.owlCarousel();
      if (prevRtl === undefined) {
        prevRtl = rtl;
        return;
      }
      if (prevRtl !== rtl && carousel) {
        prevRtl = rtl;
        carousel.to('partner-slide-0');
      }
    });
  }

  goToSlide(id: string): void {
    this.owlCarousel()?.to(id);
  }

  prev(): void {
    this.owlCarousel()?.prev();
  }

  next(): void {
    this.owlCarousel()?.next();
  }
}