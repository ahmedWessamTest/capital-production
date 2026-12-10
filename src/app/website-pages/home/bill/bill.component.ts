import { TranslatePipe } from '@ngx-translate/core';
import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import { Component, OnDestroy, ElementRef, inject, ChangeDetectionStrategy, PLATFORM_ID, signal, viewChildren, effect } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HeadingComponent } from '@core/shared/heading/heading.component';
import { Counter, UpdatedGenericDataService } from '@core/services/updated-general.service';
import { LanguageService } from '@core/services/language.service';
import { fromEvent } from 'rxjs';

interface BillItem {
  id: string;
  targetNumber: number;
  text: string;
  imageUrl: string;
  currentNumber: number;
  hasAnimated?: boolean;
}

export interface Category {
  id: number;
  en_title: string;
  ar_title: string;
  en_slug: string;
  ar_slug: string;
  en_small_description: string;
  ar_small_description: string;
  en_main_description: string;
  ar_main_description: string;
  network_link: string;
  counter_number: number | string;
  en_meta_title: string;
  ar_meta_title: string;
  en_meta_description: string;
  ar_meta_description: string;
  active_status: string;
  created_at: string;
  updated_at: string;
}

@Component({
  selector: 'app-bill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="overflow-hidden  w-full px-4 relative bg-white md:px-12 my-12" aria-labelledby="bill-heading">
      <div class="relative z-10">
        <app-heading
          id="bill-heading"
          [headingText]="'number_solid' | translate"
          [showStartSvg]="false"
          [showEndSvg]="true" />

        <div class="mx-auto flex justify-center max-w-[1300px] p-4 rounded-[100px] bg-[#EDF9FF]">
          <div class="p-6 w-full" [style.height]="isLargeScreen() ? '200px' : 'auto'">
            <ul class="counter flex flex-col lg:flex-row lg:justify-between items-center h-full" role="list">
              @for (item of billItems(); track item.id) {
                <li
                  class="flex flex-col items-center justify-center p-4 rounded-xl mb-4 lg:mb-0 lg:mr-4 last:lg:mr-0"
                  [style.max-height]="'180px'"
                  [style.flex]="isLargeScreen() ? '1 1 0%' : 'none'"
                  #itemRef
                  role="listitem"
                >
                  <span class="number font-bold" aria-hidden="true">+{{ item.currentNumber | number:'1.0-0' }}</span>
                  <span class="text">{{ item.text }}</span>
                  <img
                    [src]="item.imageUrl"
                    [alt]="item.text + ' icon'"
                    class="w-[50px] my-1 h-[50px] object-contain aspect-square"
                    loading="lazy"
                  />
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
      <img
        src="assets/policies/bg.png"
        [alt]="'pages.medical_policy.background_image_alt' | translate"
        class="hidden md:block absolute object-contain -bottom-40 h-[500px] w-[300px] -end-30 z-0"
        loading="lazy"
        aria-hidden="true"
      />
    </section>
  `,
  styles: [`
    .number {
      color: #37A6DE;
      font-family: Alexandria;
      font-size: clamp(35px, 5vw, 50px);
      font-style: normal;
      line-height: 65px;
      text-transform: capitalize;
    }
    .text {
      color: #5DB5DF;
      text-align: center;
      font-family: Alexandria;
      font-size: clamp(14px, 2vw, 16px);
      font-style: normal;
      font-weight: 400;
      line-height: 55px;
      text-transform: capitalize;
    }
  `],
  imports: [DecimalPipe, HeadingComponent, TranslatePipe],

})
export class BillComponent implements OnDestroy {
  private readonly genericDataService = inject(UpdatedGenericDataService);
  private readonly languageService = inject(LanguageService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly itemElements = viewChildren<ElementRef>('itemRef');

  private readonly currentLang = toSignal(this.languageService.currentLanguage$, {
    initialValue: this.languageService.getCurrentLanguage() || 'en'
  });
  private readonly counters = toSignal(this.genericDataService.getCounters(), {
    initialValue: [] as Counter[]
  });

  readonly billItems = signal<BillItem[]>([]);
  readonly isLargeScreen = signal<boolean>(false);
  private observer?: IntersectionObserver;

  constructor() {
    if (this.isBrowser) {
      this.checkScreenSize();
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.checkScreenSize());
    }

    effect(() => {
      const counters = this.counters();
      const lang = this.currentLang();
      if (counters.length === 0) return;

      this.billItems.set(
        counters.map((counter, index) => ({
          id: `item${index + 1}`,
          targetNumber: Number(counter.counter_value) || 0,
          text: lang === 'ar' ? counter.ar_name : counter.en_name,
          imageUrl: `assets/policies/${['medical-icon.png', 'job-icon.png', 'car-icon.png', 'building-icon.png'][index % 4]}`,
          currentNumber: 0,
          hasAnimated: false
        }))
      );
    });

    effect(() => {
      const elements = this.itemElements();
      if (this.isBrowser && elements.length > 0) {
        this.setupIntersectionObserver(elements);
      }
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  private setupIntersectionObserver(elements: readonly ElementRef[]): void {
    this.observer?.disconnect();

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = elements.findIndex((el) => el.nativeElement === entry.target);
          const items = this.billItems();
          if (index !== -1 && entry.isIntersecting && items[index] && !items[index].hasAnimated) {
            this.billItems.update(current =>
              current.map((item, idx) => idx === index ? { ...item, hasAnimated: true } : item)
            );
            this.startCountAnimation(items[index]);
          }
        });
      },
      { threshold: 0.2 }
    );

    elements.forEach((el) => this.observer?.observe(el.nativeElement));
  }

  private startCountAnimation(item: BillItem): void {
    const steps = 60;
    const stepValue = item.targetNumber / steps;
    let currentStep = 0;

    const update = () => {
      currentStep++;
      const newCurrentNumber = Math.min(
        item.targetNumber,
        Math.ceil(currentStep * stepValue)
      );

      this.billItems.update(items =>
        items.map(billItem =>
          billItem.id === item.id && billItem.currentNumber !== newCurrentNumber
            ? { ...billItem, currentNumber: newCurrentNumber }
            : billItem
        )
      );

      if (currentStep < steps) {
        requestAnimationFrame(update);
      }
    };

    requestAnimationFrame(update);
  }

  private checkScreenSize(): void {
    if (this.isBrowser) {
      this.isLargeScreen.set(window.innerWidth >= 1024);
    }
  }
}
