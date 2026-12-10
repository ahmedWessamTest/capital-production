
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { GovernorateOption } from '@core/shared/policy-drop-down/policy-drop-down.component';
import { CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '@core/services/language.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { BuildingCategory, BuildingInsuranceService } from '@core/services/policies/building-policy.service';

import { SafeHtmlPipe } from '@core/pipes/safe-html.pipe';
import { Counter, UpdatedGenericDataService } from '@core/services/updated-general.service';
import { PartnersLogosComponent } from "../parteners-logos/parteners-logos.component";
import { Meta, Title } from '@angular/platform-browser';
import { BuildingIndividualFormComponent } from "./building-individual-form/building-individual-form.component";
import { LeadTypeConfig, LeadTypeSelectorComponent } from '@core/shared/lead-type-selector/lead-type-selector.component';
import { BuildingCorporateFormComponent } from "./building-corporate-form/building-corporate-form.component";

@Component({
  selector: 'app-building-policy',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CarouselModule,
    TranslatePipe,
    SafeHtmlPipe,
    PartnersLogosComponent,
    BuildingIndividualFormComponent,
    LeadTypeSelectorComponent,
    BuildingCorporateFormComponent
  ],
  templateUrl: './building-policy.component.html',
  styleUrls: ['./building-policy.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuildingPolicyComponent implements OnInit {
  private buildingInsuranceService = inject(BuildingInsuranceService);
  public translate = inject(TranslateService);
  private languageService = inject(LanguageService);
  private alertService = inject(AlertService);
  private genericDataService = inject(UpdatedGenericDataService);
  private meta = inject(Meta);
  private title = inject(Title);
  private destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  platformId = inject(PLATFORM_ID);

  readonly showForm = signal(false);
  readonly leadId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly isContentLoading = signal(true);
  readonly counters = signal<Counter[]>([]);
  readonly isTextContentLoading = signal(true);
  readonly isImageLoading = signal(false);
  readonly imageLoaded = signal(false);

  readonly countries = signal<GovernorateOption[]>([]);
  readonly category = signal<BuildingCategory | null>(null);
  readonly userSelectedLead = signal<'corporate' | 'individual'>('individual');
  readonly leadType = signal<'corporate' | 'individual' | null>(null);
  readonly showSelectLead = signal(false);
  readonly currentLanguage = this.languageService.currentLanguage;

  leadTypeConfig: LeadTypeConfig = {
    title: 'pages.professional_indemnity.form.lead_type.can_i_know',
    subtitle: 'pages.professional_indemnity.form.lead_type.individual_or_corporate',
    description: 'pages.professional_indemnity.form.lead_type.because_it_will_make_a_big_different_in_your_steps',
    nextButtonText: 'pages.professional_indemnity.form.lead_type.next_button',
    options: [
      {
        value: 'individual',
        translationKey: 'pages.professional_indemnity.form.lead_type.individual'
      },
      {
        value: 'corporate',
        translationKey: 'pages.professional_indemnity.form.lead_type.corporate'
      }
    ]
  };

  steps = [
    { en_title: 'Personal Information', ar_title: 'المعلومات الشخصية', formFields: ['name', 'phone', 'email'] },
    { en_title: 'Building Type', ar_title: 'نوع المبنى', formFields: ['buildType'] },
    { en_title: 'Country', ar_title: 'البلد', formFields: ['country'] },
    { en_title: 'Building Value', ar_title: 'قيمة المبنى', formFields: ['buildingValue'] },
    { en_title: 'Select Plan', ar_title: 'اختيار الخطة', formFields: [] },
    { en_title: 'Payment', ar_title: 'الدفع', formFields: ['paymentType', 'paymentMethod'] }
  ];

  private readonly baseOptions: OwlOptions = {
    loop: true,
    mouseDrag: true,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    navSpeed: 700,
    smartSpeed: 700,
    navText: ['<', '>'],
    nav: true,
    center: true,
    autoplay: true,
    margin: 16,
    responsive: {
      0: { items: 1, nav: true },
      400: { items: 1, nav: true },
      600: { items: 2, nav: true },
      1000: { items: 3, nav: true }
    },
    rtl: false
  };

  readonly customOptions = computed<OwlOptions>(() => {
    const isRtl = this.currentLanguage() === 'ar';
    return {
      ...this.baseOptions,
      rtl: isRtl,
      navText: isRtl ? ['التالي', 'السابق'] : ['Previous', 'Next']
    };
  });

  ngOnInit(): void {
    this.isTextContentLoading.set(true);
    this.isImageLoading.set(false);
    this.imageLoaded.set(false);

    this.buildingInsuranceService.fetchBuildingData().pipe(
      takeUntilDestroyed(this.destroyRef),
      tap(data => {
        this.category.set(data.category);

        const metaTitle = this.translate.currentLang() === 'ar' ? data.category.ar_meta_title : data.category.en_meta_title;
        const metaDescription = this.translate.currentLang() === 'ar' ? data.category.ar_meta_description : data.category.en_meta_description;
        this.title.setTitle(metaTitle);
        this.meta.updateTag({ name: 'description', content: metaDescription });

        this.countries.set(data.countries.map(country => ({
          id: country.id,
          name: country.en_title,
          code: country.en_title,
          en_name: country.en_title,
          ar_name: country.ar_title
        })));
        this.isTextContentLoading.set(false);
      }),
      catchError(err => {
        console.error('Error fetching building data:', err);
        this.alertService.showNotification({
          translationKeys: { message: 'pages.building_policy.errors.data_fetch_failed' }
        });
        this.isTextContentLoading.set(false);
        return of(null);
      })
    ).subscribe();

    this.genericDataService.getCounters()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {
        this.counters.set(data.filter(counter => counter.id === 5));
      });
  }

  onImageLoad(): void {
    this.imageLoaded.set(true);
    this.isImageLoading.set(false);
  }

  onImageError(): void {
    this.isImageLoading.set(false);
    this.imageLoaded.set(false);
    this.alertService.showNotification({
      translationKeys: { message: 'pages.building_policy.errors.image_load_failed' }
    });
  }

  scrollToForm(): void {
    setTimeout(() => {
      if (isPlatformBrowser(this.platformId)) {
        const formElement = this.document.getElementById('policy-form');
        if (formElement) {
          formElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }, 50);
  }

  goBack() {
    history.back();
  }

  onLeadTypeSelected(value: string): void {
    if (value === 'corporate' || value === 'individual') {
      this.userSelectedLead.set(value);
    }
  }

  selectFrom() {
    this.leadType.set(this.userSelectedLead());
    this.showSelectLead.set(false);
  }
}
