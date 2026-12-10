import { Component, ChangeDetectionStrategy, inject, PLATFORM_ID, input, viewChild, signal, computed, effect, untracked } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { CarouselModule, OwlOptions, SlidesOutputData, CarouselComponent } from 'ngx-owl-carousel-o';
import { LanguageService } from '../../../core/services/language.service';
import { HeadingComponent } from "@core/shared/heading/heading.component";
import { TranslatePipe } from '@ngx-translate/core';
import { Testimonial, UpdatedGenericDataService } from '@core/services/updated-general.service';

interface LocalTestimonial {
  id: string | number;
  en_name: string;
  ar_name: string;
  en_job: string;
  ar_job: string;
  en_text: string;
  ar_text: string;
  imageSrc?: string;
  imageAlt?: string;
}

@Component({
  selector: 'app-testimonials-section',
  imports: [CarouselModule, HeadingComponent, TranslatePipe],
  templateUrl: './testimonials-section.component.html',
  styleUrls: ['./testimonials-section.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestimonialsSectionComponent {
  private readonly document = inject(DOCUMENT);
  private readonly languageService = inject(LanguageService);
  private readonly genericDataService = inject(UpdatedGenericDataService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly owlTestimonials = viewChild<CarouselComponent>('owlTestimonials');
  readonly testimonialsData = input<Testimonial[]>([]);

  private readonly storeTestimonials = toSignal(this.genericDataService.testimonials$, {
    initialValue: [] as Testimonial[]
  });

  readonly testimonials = computed<LocalTestimonial[]>(() => {
    const inputData = this.testimonialsData();
    const data = inputData.length > 0 ? inputData : (this.storeTestimonials() ?? []);
    return data as unknown as LocalTestimonial[];
  });

  readonly currentLanguage = toSignal(this.languageService.currentLanguage$, {
    initialValue: this.languageService.getCurrentLanguage() || 'en'
  });

  private readonly baseOptions: OwlOptions = {
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: true,
    smartSpeed: 700,
    margin: 20,
    center: true,
    nav: false,
    autoWidth: false,
    responsive: {
      0: {
        items: 1,
      },
      768: {
        items: 2
      }
    },
    rtl: false
  };

  readonly customOptions = computed<OwlOptions>(() => ({
    ...this.baseOptions,
    rtl: this.currentLanguage() === 'ar'
  }));

  readonly activeTestimonialIndex = signal<number>(0);

  constructor() {
    let prevRtl: boolean | undefined;
    effect(() => {
      const rtl = this.currentLanguage() === 'ar';
      const carousel = this.owlTestimonials();
      const list = this.testimonials();
      if (prevRtl === undefined) {
        prevRtl = rtl;
        return;
      }
      if (prevRtl !== rtl) {
        prevRtl = rtl;
        untracked(() => {
          if (carousel && list.length > 0) {
            const idx = this.activeTestimonialIndex();
            const safeIdx = idx >= 0 && idx < list.length ? idx : 0;
            const currentSlideId = `${list[safeIdx].id}+${safeIdx}`;
            carousel.to(currentSlideId);
          }
        });
      }
    });
  }

  getData(data: SlidesOutputData): void {
    if (data?.startPosition !== undefined && data.startPosition !== this.activeTestimonialIndex()) {
      this.activeTestimonialIndex.set(data.startPosition);
      const active = this.testimonials()[data.startPosition];
      if (active) {
        this.announceSlideChange(String(active.id));
      }
    }
  }

  moveToSlide(carousel: CarouselComponent, id: string): void {
    carousel.to(id);
    this.announceSlideChange(id);
  }

  private announceSlideChange(slideId: string): void {
    if (isPlatformBrowser(this.platformId)) {
      const liveRegion = this.document.getElementById('testimonial-live-region');
      if (liveRegion) {
        const list = this.testimonials();
        const slideIndex = list.findIndex(t => String(t.id) === slideId);
        if (slideIndex !== -1) {
          liveRegion.textContent = `Now viewing testimonial ${slideIndex + 1} of ${list.length} by ${this.currentLanguage() === 'en' ? list[slideIndex].en_name : list[slideIndex].ar_name}.`;
        }
      }
    }
  }

  getName(testimonial: LocalTestimonial): string {
    return this.currentLanguage() === 'en' ? testimonial.en_name : testimonial.ar_name;
  }

  getPosition(testimonial: LocalTestimonial): string {
    return this.currentLanguage() === 'en' ? testimonial.en_job : testimonial.ar_job;
  }

  getText(testimonial: LocalTestimonial): string {
    return this.currentLanguage() === 'en' ? testimonial.en_text : testimonial.ar_text;
  }
}
