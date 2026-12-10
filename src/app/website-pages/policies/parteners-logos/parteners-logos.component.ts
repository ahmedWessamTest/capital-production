
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { API_CONFIG } from '@core/conf/api.config';
import { UpdatedGenericDataService } from '@core/services/updated-general.service';
import {
  CarouselComponent,
  CarouselModule,
  OwlOptions,
} from 'ngx-owl-carousel-o';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-partners-logos',
  imports: [CarouselModule],
  templateUrl: './parteners-logos.component.html',
  styleUrls: ['./parteners-logos.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnersLogosComponent {
  private languageService = inject(LanguageService);
  private dataService = inject(UpdatedGenericDataService);
  private destroyRef = inject(DestroyRef);

  readonly owlCarousel = viewChild<CarouselComponent>('owlCarousel');
  readonly policyType = input<'medical' | 'motor' | 'property' | 'job' | null>(null);

  readonly isRtl = this.languageService.isRtl;

  readonly partners = signal<
    {
      en_name: string;
      ar_name: string;
      image: string;
      alt: string;
      id: number;
      category_id?: number;
    }[]
  >([]);

  readonly isImageLoaded = signal<Record<number, boolean>>({});
  readonly isLoading = signal(true);

  readonly IMAGE_BASE_URL = API_CONFIG.BASE_URL_IMAGE;

  private readonly baseOptions: OwlOptions = {
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    margin: 48,
    navSpeed: 700,
    smartSpeed: 700,
    autoplay: true,
    autoWidth: false,
    navText: ['', ''],
    center: false,
    nav: false,
    rtl: false,
    skip_validateItems: true,
    autoplayTimeout: 3000,
    autoplaySpeed: 700,
    stagePadding: 0,
    slideBy: 1,
    responsive: {
      0: { items: 1, margin: 12 },
      500: { items: 3, margin: 12 },
    },
  };

  readonly customOptions = computed<OwlOptions>(() => ({
    ...this.baseOptions,
    rtl: this.isRtl(),
  }));

  constructor() {
    effect(() => {
      const type = this.policyType();
      if (type) {
        this.loadPartnersData(type);
      }
    });
  }

  private loadPartnersData(policyType: 'medical' | 'motor' | 'property' | 'job'): void {
    this.isLoading.set(true);
    const categoryIdMap: Record<string, number> = {
      medical: 1,
      motor: 2,
      property: 3,
      job: 5,
    };

    const categoryId = categoryIdMap[policyType];
    if (!categoryId) return;

    this.dataService
      .getSingleCategory(categoryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const category = (res as { category?: { partners?: { ar_partner_name: string; en_partner_name: string; partner_image: string; id: number; category_id: number }[] } })?.category;
          const mapped = (category?.partners ?? []).map((partner) => ({
            ar_name: partner.ar_partner_name,
            en_name: partner.en_partner_name,
            image: this.IMAGE_BASE_URL + partner.partner_image,
            alt: `${partner.en_partner_name} Logo`,
            id: partner.id,
            category_id: partner.category_id,
          }));

          this.partners.set(mapped);
          this.isImageLoaded.set({});
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error fetching partners:', err);
          this.partners.set([]);
          this.isLoading.set(false);
        },
      });
  }

  onImageLoad(partnerId: number): void {
    this.isImageLoaded.update((loaded) => ({ ...loaded, [partnerId]: true }));
  }

  onImageError(partnerId: number): void {
    const partner = this.partners().find((p) => p.id === partnerId);
    if (partner && partner.image !== '/assets/logo/logo.webp') {
      this.partners.update((currentPartners) =>
        currentPartners.map((p) =>
          p.id === partnerId
            ? { ...p, image: '/assets/logo/logo.webp' }
            : p
        )
      );
    } else {
      this.isImageLoaded.update((loaded) => ({ ...loaded, [partnerId]: true }));
    }
    console.warn(`Failed to load image for partner ${partnerId}`);
  }

  shouldShowLoading(partnerId: number): boolean {
    return !this.isImageLoaded()[partnerId];
  }
}
