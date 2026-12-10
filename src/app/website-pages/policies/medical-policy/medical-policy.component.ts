

import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, OnInit, ElementRef, AfterViewInit, inject, PLATFORM_ID, signal, viewChild, viewChildren } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { GovernorateOption } from '@core/shared/policy-drop-down/policy-drop-down.component';
import { CarouselComponent, CarouselModule, OwlOptions } from 'ngx-owl-carousel-o';
import { of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { LanguageService } from '@core/services/language.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { MedicalInsurance, MedicalCategory, MedicalInsuranceService } from '@core/services/policies/medical-policy.service';
import { Counter, UpdatedGenericDataService } from '@core/services/updated-general.service';

import { SafeHtmlPipe } from '@core/pipes/safe-html.pipe';
import { PartnersLogosComponent } from "../parteners-logos/parteners-logos.component";
import { Meta, Title } from '@angular/platform-browser';
import { MedicalIndividualFormComponent } from "./medical-individual-form/medical-individual-form.component";
import { MedicalCorporateFormComponent } from "./medical-corporate-form/medical-corporate-form.component";
import { LeadTypeConfig, LeadTypeSelectorComponent } from "@core/shared/lead-type-selector/lead-type-selector.component";

@Component({
  selector: 'app-medical-policy',

  imports: [
    CommonModule,
    SafeHtmlPipe,
    ReactiveFormsModule,
    CarouselModule,
    TranslatePipe,
    PartnersLogosComponent,
    MedicalIndividualFormComponent,
    MedicalCorporateFormComponent,
    LeadTypeSelectorComponent
  ],
  templateUrl: './medical-policy.component.html',
  styleUrls: ['./medical-policy.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedicalPolicyComponent implements OnInit, AfterViewInit {
  private readonly document = inject(DOCUMENT);
  private medicalInsuranceService = inject(MedicalInsuranceService);
  public translate = inject(TranslateService);
  public languageService = inject(LanguageService);
  private alertService = inject(AlertService);
  private genericDataService = inject(UpdatedGenericDataService);
  private meta = inject(Meta);
  private title = inject(Title);
  private destroyRef = inject(DestroyRef);
  private platformId = inject(PLATFORM_ID);

  readonly owlCarousel = viewChild<CarouselComponent>('owlCarousel');
  readonly planCards = viewChildren<ElementRef>('planCard');

  readonly showForm = signal(false);
  readonly step = signal(0);
  readonly progress = signal(20);
  readonly selectedPlan = signal<MedicalInsurance | null>(null);
  readonly leadId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly isTextContentLoading = signal(true);
  readonly isImageLoading = signal(false);
  readonly imageLoaded = signal(false);
  readonly isNeedCallLoading = signal(false);
  readonly showPlans = signal(false);
  readonly counters = signal<Counter[]>([]);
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
  readonly plans = signal<MedicalInsurance[]>([]);
  genders: GovernorateOption[] = [
    { id: 'male', name: 'Male', code: 'MALE', en_name: 'Male', ar_name: 'ذكر' },
    { id: 'female', name: 'Female', code: 'FEMALE', en_name: 'Female', ar_name: 'أنثى' }
  ];
  readonly category = signal<MedicalCategory | null>(null);

  steps = [
    { en_title: 'Personal Information', ar_title: 'المعلومات الشخصية', formFields: ['name', 'phone', 'email'] },
    { en_title: 'Birthdate', ar_title: 'تاريخ الميلاد', formFields: ['birthdate'] },
    { en_title: 'Gender', ar_title: 'الجنس', formFields: ['gender'] },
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
    nav: false,
    center: true,
    autoplay: true,
    margin: 16,
    responsive: {
      0: { items: 1, nav: false },
      400: { items: 1, nav: false },
      600: { items: 2, nav: false },
      1000: { items: 3, nav: false }
    }
  };

  readonly customOptions = computed<OwlOptions>(() => {
    const isRtl = this.currentLanguage() === 'ar';
    return {
      ...this.baseOptions,
      rtl: isRtl,
      navText: isRtl ? ['التالي', 'السابق'] : ['Previous', 'Next'],
    };
  });

  today: string;

  goBack() {
    history.back();
  }
  constructor() {
    this.today = new Date().toISOString().split('T')[0];

    effect(() => {
      const show = this.alertService.showAlert();
      if (!show && this.step() === 3) {
        this.showPlans.set(true);
      }
    });
  }


  ngOnInit(): void {
    this.isTextContentLoading.set(true);
    this.isImageLoading.set(false); // Initialize to false to trigger image load immediately
    this.imageLoaded.set(false);
    this.genericDataService.getCounters().subscribe(data => {
      this.counters.set(data.filter((counter: Counter) => counter.id === 7));
    });

    this.medicalInsuranceService.fetchMedicalData().pipe(
      tap(data => {
        this.category.set(data.category);
        this.plans.set(this.medicalInsuranceService.getActiveInsurances());

        const metaTitle = this.translate.currentLang() === 'ar' ? data.category.ar_meta_title : data.category.en_meta_title;
        const metaDescription = this.translate.currentLang() === 'ar' ? data.category.ar_meta_description : data.category.en_meta_description;
        this.title.setTitle(metaTitle);
        this.meta.updateTag({ name: 'description', content: metaDescription });
        this.isTextContentLoading.set(false);
      }),
      catchError(err => {
        console.error('Error fetching medical data:', err);
        this.alertService.showNotification({
          translationKeys: { message: 'pages.medical_policy.errors.data_fetch_failed' }
        });
        this.isTextContentLoading.set(false);
        return of(null);
      })
    ).subscribe();
  }

  onImageLoad(): void {
    this.imageLoaded.set(true);
    this.isImageLoading.set(false);
  }

  onImageError(): void {
    this.isImageLoading.set(false);
    this.imageLoaded.set(false);
    this.alertService.showNotification({
      translationKeys: { message: 'pages.medical_policy.errors.image_load_failed' }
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

  ngAfterViewInit() {
    setTimeout(() => {
      if (isPlatformBrowser(this.platformId)) {
        const elements = this.document.querySelectorAll<HTMLElement>('.plan-card');
        let maxHeight = 0;

        elements.forEach(el => {
          el.style.height = 'auto';
          const height = el.offsetHeight;
          if (height > maxHeight) {
            maxHeight = height;
          }
        });

        elements.forEach(el => {
          el.style.height = `${maxHeight}px`;
        });
      }
    }, 100);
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
