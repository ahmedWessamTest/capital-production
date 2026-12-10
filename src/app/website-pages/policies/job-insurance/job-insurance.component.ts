import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ReactiveFormsModule,
} from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { SafeHtmlPipe } from '@core/pipes/safe-html.pipe';
import { AuthService } from '@core/services/auth/auth.service';
import { LanguageService } from '@core/services/language.service';
import {
  JopPolicyService,
} from '@core/services/policies/jop-policy.service';
import {
  Counter,
  UpdatedGenericDataService,
} from '@core/services/updated-general.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { PartnersLogosComponent } from '../parteners-logos/parteners-logos.component';
import { JopCategory, JopInsurance } from './res/JobInsurancePolicy';
import { JobIndividualFormComponent } from './individual-form/job-individual-form.component';
import { JobCorporateFormComponent } from "./job-corporate-form/job-corporate-form.component";
import { LeadTypeConfig, LeadTypeSelectorComponent } from "@core/shared/lead-type-selector/lead-type-selector.component";

@Component({
  selector: 'app-job-insurance',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslatePipe,
    SafeHtmlPipe,
    PartnersLogosComponent,
    JobIndividualFormComponent,
    JobCorporateFormComponent,
    LeadTypeSelectorComponent
  ],
  templateUrl: './job-insurance.component.html',
  styleUrl: './job-insurance.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobInsuranceComponent implements OnInit {
  private authService = inject(AuthService);
  private jopPolicyService = inject(JopPolicyService);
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
  readonly showPlans = signal(false);
  readonly showSelectLead = signal(false);
  readonly counters = signal<Counter[]>([]);
  readonly isTextContentLoading = signal(true);
  readonly isImageLoading = signal(false);
  readonly imageLoaded = signal(false);
  readonly plans = signal<JopInsurance[]>([]);
  readonly category = signal<JopCategory | null>(null);
  readonly leadType = signal<'corporate' | 'individual' | null>(null);
  readonly userSelectedLead = signal<'corporate' | 'individual'>('individual');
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

  ngOnInit(): void {
    this.isTextContentLoading.set(true);
    this.isImageLoading.set(false);
    this.imageLoaded.set(false);

    if (typeof window !== 'undefined' && this.authService.isAuthenticated()) {
      this.authService.getUserData();
    }

    this.jopPolicyService
      .getInsurancePolicies()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        tap((data) => {
          this.category.set(data.category);

          const metaTitle =
            this.translate.currentLang() === 'ar'
              ? data.category.ar_meta_title
              : data.category.en_meta_title;
          const metaDescription =
            this.translate.currentLang() === 'ar'
              ? data.category.ar_meta_description
              : data.category.en_meta_description;
          this.title.setTitle(metaTitle);
          this.meta.updateTag({
            name: 'description',
            content: metaDescription,
          });
          this.isTextContentLoading.set(false);
        }),
        catchError((err) => {
          console.error('Error fetching job data:', err);
          this.alertService.showNotification({
            translationKeys: {
              message: 'pages.professional_indemnity.errors.data_fetch_failed',
            },
          });
          this.isTextContentLoading.set(false);
          return of(null);
        })
      )
      .subscribe();

    this.genericDataService.getCounters()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        this.counters.set(data.filter((counter) => counter.id === 5));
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
      translationKeys: {
        message: 'pages.professional_indemnity.errors.image_load_failed',
      },
    });
  }

  scrollToForm(): void {
    setTimeout(() => {
      if (isPlatformBrowser(this.platformId)) {
        const formElement = this.document.getElementById('lead-type-choice');
        if (formElement) {
          formElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }, 50);
  }

  isValidUrl(str: string): boolean {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  }

  goBack() {
    history.back();
  }

  isNumber(str: string): boolean {
    return !isNaN(Number(str)) && str.trim() !== '';
  }

  preventPaste(event: Event): void {
    event.preventDefault();
  }

  preventNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = [
      'Backspace',
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
    ];
    if (!/[0-9]/.test(event.key) && !allowedKeys.includes(event.key)) {
      event.preventDefault();
    }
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
