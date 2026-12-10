
import { Component, OnInit, OnDestroy, AfterViewInit, ChangeDetectionStrategy, PLATFORM_ID, inject, input, viewChild, signal, computed, effect, untracked, afterNextRender } from '@angular/core';
import { isPlatformBrowser, DOCUMENT, NgOptimizedImage } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { CarouselModule, OwlOptions, SlidesOutputData, CarouselComponent } from 'ngx-owl-carousel-o';
import { fromEvent } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { LanguageService } from '../../../core/services/language.service';
import { API_CONFIG } from '@core/conf/api.config';
import { Slider, UpdatedGenericDataService } from '@core/services/updated-general.service';

@Component({
  selector: 'app-hero-section',
  imports: [CarouselModule, NgOptimizedImage],
  templateUrl: './hero-section.component.html',
  styleUrl: './hero-section.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroSectionComponent implements OnInit, OnDestroy, AfterViewInit {
  private readonly document = inject(DOCUMENT);
  private readonly languageService = inject(LanguageService);
  private readonly genericDataService = inject(UpdatedGenericDataService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly IMAGE_URL: string = API_CONFIG.BASE_URL_IMAGE;

  readonly owlCar = viewChild<CarouselComponent>('owlCar');
  readonly sliders = input<Slider[]>([]);

  private readonly storeSliders = toSignal(this.genericDataService.sliders$, { initialValue: [] as Slider[] });
  readonly currentLanguage = toSignal(this.languageService.currentLanguage$, {
    initialValue: this.languageService.getCurrentLanguage() || 'en'
  });

  private readonly effectiveSliders = computed<Slider[]>(() => {
    const inputSliders = this.sliders();
    return inputSliders.length > 0 ? inputSliders : (this.storeSliders() ?? []);
  });

  readonly slides = computed(() =>
    this.effectiveSliders().map(slider => ({
      id: `slide-${slider.id}`,
      image: this.IMAGE_URL + slider.image,
      alt: `Illustration for ${slider.en_title}`,
      en_title: slider.en_title,
      ar_title: slider.ar_title,
      en_description: slider.en_description,
      ar_description: slider.ar_description,
      en_buttonText: 'Download The App',
      ar_buttonText: 'تحميل التطبيق'
    }))
  );

  readonly isLoading = signal<boolean>(true);
  readonly showCarousel = signal<boolean>(false);
  readonly isCarouselReady = signal<boolean>(false);
  private readonly rafId = signal<number>(0);
  private loadingTimerId: ReturnType<typeof setTimeout> | null = null;

  private readonly baseOptions: OwlOptions = {
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    nav: false,
    items: 1,
    autoplay: true,
    autoplayTimeout: 20000,
    autoplaySpeed: 0,
    animateOut: false,
    animateIn: false,
    smartSpeed: 0,
    responsive: {
      0: { items: 1 },
      768: { items: 1 },
    },
    dotsSpeed: 1000,
    navSpeed: 0,
  };

  readonly customOptions = computed<OwlOptions>(() => ({
    ...this.baseOptions,
    rtl: this.currentLanguage() === 'ar'
  }));

  readonly isDragging = signal<boolean>(false);
  readonly activeSlideIndex = signal<number>(0);
  readonly activeSlides = signal<SlidesOutputData | undefined>(undefined);
  readonly isAnimating = signal<boolean>(false);
  readonly currentSlideKey = signal<number>(0);
  readonly sliderHeight = signal<string>('800px');
  readonly aboutDownload = signal<string | undefined>(undefined);
  private readonly loadedImages = new Set<number>();

  constructor() {
    afterNextRender(() => {
      this.showCarousel.set(true);
    });

    if (isPlatformBrowser(this.platformId)) {
      fromEvent(window, 'resize')
        .pipe(debounceTime(100), takeUntilDestroyed())
        .subscribe(() => {
          this.calculateSliderHeight();
        });
    }

    effect(() => {
      const currentSlides = this.slides();
      if (currentSlides.length > 0 && untracked(() => this.isLoading())) {
        this.setLoadingComplete();
      }
    });

    effect(() => {
      this.currentLanguage();
      const carousel = this.owlCar();
      const currentSlides = this.slides();
      untracked(() => {
        if (carousel && !this.isLoading() && currentSlides.length > 0) {
          const currentSlideId = currentSlides[this.activeSlideIndex()]?.id || currentSlides[0]?.id;
          if (currentSlideId) {
            carousel.to(currentSlideId);
          }
        }
      });
    });
  }

  ngOnInit(): void {
    this.calculateSliderHeight();

    if (isPlatformBrowser(this.platformId)) {
      try {
        const raw = localStorage.getItem('aboutDownload');
        const parsed = raw ? JSON.parse(raw) : null;
        this.aboutDownload.set(parsed?.android_download_link);
      } catch {
        this.aboutDownload.set(undefined);
      }
    }
  }

  ngAfterViewInit(): void {
    this.safeRequestAnimationFrame(() => {
      this.calculateSliderHeight();
    });
  }

  ngOnDestroy(): void {
    if (this.rafId() && isPlatformBrowser(this.platformId)) {
      cancelAnimationFrame(this.rafId());
    }
    if (this.loadingTimerId !== null) {
      clearTimeout(this.loadingTimerId);
      this.loadingTimerId = null;
    }
  }

  private safeRequestAnimationFrame(callback: () => void): void {
    if (isPlatformBrowser(this.platformId)) {
      if (this.rafId()) {
        cancelAnimationFrame(this.rafId());
      }
      this.rafId.set(
        requestAnimationFrame(() => {
          callback();
          this.rafId.set(0);
        })
      );
    } else {
      callback();
    }
  }

  private preloadCriticalImages(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const currentSlides = this.slides();
    if (currentSlides.length > 0) {
      const criticalImages = currentSlides.slice(0, 2);
      criticalImages.forEach((slide, index) => {
        const img = new Image();
        img.src = slide.image;
        if (index === 0) {
          img.fetchPriority = 'high';
          img.onload = () => {
            if (this.isLoading()) {
              this.onImageLoad(0);
            }
          };
          if (img.complete) {
            this.onImageLoad(0);
          }
        }
      });
    }
  }

  onCarouselInitialized(data: SlidesOutputData): void {
    this.isCarouselReady.set(true);
    this.getData(data);
  }

  getData(data: SlidesOutputData): void {
    this.activeSlides.set(data);
    if (data?.startPosition !== undefined && data.startPosition !== this.activeSlideIndex()) {
      this.activeSlideIndex.set(data.startPosition);
      this.triggerContentAnimation();
    }
  }

  handleDragging(event: { dragging: boolean; data: SlidesOutputData }): void {
    this.isDragging.set(event.dragging);
  }

  moveToSlide(id: string): void {
    const carousel = this.owlCar();
    if (this.isLoading() || !carousel) return;

    const slideIndex = this.slides().findIndex(s => s.id === id);
    if (slideIndex === -1 || slideIndex === this.activeSlideIndex()) return;

    this.isAnimating.set(true);
    this.activeSlideIndex.set(slideIndex);
    carousel.to(id);
    this.triggerContentAnimation();
    this.announceSlideChange(id);
  }

  private triggerContentAnimation(): void {
    this.currentSlideKey.set(Date.now());
    this.safeRequestAnimationFrame(() => {
      this.isAnimating.set(false);
    });
  }

  calculateSliderHeight(): void {
    if (isPlatformBrowser(this.platformId)) {
      const navbar = this.document.querySelector('header');
      if (navbar) {
        const navbarHeight = navbar.offsetHeight;
        const viewportHeight = window.innerHeight;
        const calculatedHeight = viewportHeight - navbarHeight;
        this.sliderHeight.set(`${calculatedHeight}px`);
      } else {
        const viewportHeight = window.innerHeight;
        const estimatedNavHeight = window.innerWidth >= 768 ? 226 : 60;
        this.sliderHeight.set(`${viewportHeight - estimatedNavHeight}px`);
      }
    } else {
      this.sliderHeight.set('800px');
    }
  }

  private announceSlideChange(slideId: string): void {
    if (isPlatformBrowser(this.platformId)) {
      const liveRegion = this.document.getElementById('carousel-live-region');
      if (liveRegion) {
        const currentSlides = this.slides();
        const slideIndex = currentSlides.findIndex(s => s.id === slideId);
        if (slideIndex !== -1) {
          liveRegion.textContent = `Now on slide ${slideIndex + 1} of ${currentSlides.length}: ${this.currentLanguage() === 'en' ? currentSlides[slideIndex].en_title : currentSlides[slideIndex].ar_title}.`;
        }
      }
    }
  }

  getTitle(slide: { en_title: string; ar_title: string }): string {
    return this.currentLanguage() === 'en' ? slide.en_title : slide.ar_title;
  }

  getDescription(slide: { en_description: string; ar_description: string }): string {
    return this.currentLanguage() === 'en' ? slide.en_description : slide.ar_description;
  }

  getButtonText(slide: { en_buttonText: string; ar_buttonText: string }): string {
    return this.currentLanguage() === 'en' ? slide.en_buttonText : slide.ar_buttonText;
  }

  onImageLoad(index: number): void {
    this.loadedImages.add(index);
    if (index === 0 && this.isLoading()) {
      this.isLoading.set(false);
    }
  }

  private setLoadingComplete(): void {
    if (this.slides().length > 0) {
      if (!isPlatformBrowser(this.platformId)) {
        this.isLoading.set(false);
        return;
      }
      this.preloadCriticalImages();
      if (this.loadingTimerId !== null) {
        clearTimeout(this.loadingTimerId);
      }
      this.loadingTimerId = setTimeout(() => {
        this.loadingTimerId = null;
        if (this.isLoading()) {
          this.isLoading.set(false);
        }
      }, 100);
    }
  }
}