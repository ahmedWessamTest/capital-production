import { ChangeDetectionStrategy, Component, DestroyRef, effect, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { UpdatedGenericDataService } from '@core/services/updated-general.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { ContactFormErrors, ContactService } from '@core/services/contact.service';
import { Router } from '@angular/router';
import { AlertService } from '@core/shared/alert/alert.service';
import { LanguageService } from '@core/services/language.service';
import { Meta, Title } from '@angular/platform-browser';
import { PhoneFormatPipe } from '@core/pipes/phone-format.pipe';

@Component({
  selector: 'app-contact-page',

  imports: [CommonModule, ReactiveFormsModule, TranslatePipe, PhoneFormatPipe],
  templateUrl: './contact-page.component.html',
  styleUrl: './contact-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('skeletonAnimation', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-in', style({ opacity: 1 })),
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0 })),
      ]),
    ]),
    trigger('formAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('500ms 300ms ease-in', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0, transform: 'translateY(10px)' })),
      ]),
    ]),
    trigger('cardsAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('500ms 300ms ease-in', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0, transform: 'translateY(10px)' })),
      ]),
    ]),
  ],
})
export class ContactPageComponent implements OnInit {
  private genericDataService = inject(UpdatedGenericDataService);
  private contactService = inject(ContactService);
  public translate = inject(TranslateService);
  private alertService = inject(AlertService);
  private router = inject(Router);
  private languageService = inject(LanguageService);
  private meta = inject(Meta);
  private title = inject(Title);
  private destroyRef = inject(DestroyRef);

  contactForm!: FormGroup;
  readonly contactData = this.genericDataService.contactData;
  readonly lang = this.languageService.currentLanguage;
  isLoading = signal(true);
  isMapLoading = signal(true);
  isImageLoading = signal(true);
  formErrors = signal<ContactFormErrors | null>(null);
  formSuccess = signal<string | null>(null);
  isSubmitting = signal(false);

  constructor() {
    effect(() => {
      const data = this.contactData();
      const lang = this.lang();
      if (data && this.router.url.includes('/contact')) {
        const metaTitle = lang === 'ar' ? data.contact.ar_meta_title : data.contact.en_meta_title;
        const metaDescription = lang === 'ar' ? data.contact.ar_meta_description : data.contact.en_meta_description;
        this.title.setTitle(metaTitle);
        this.meta.updateTag({ name: 'description', content: metaDescription });
      }
    });
  }

  ngOnInit(): void {
    this.initForm();
    this.fetchContactData();
    setTimeout(() => {
      this.isMapLoading.set(false);
    }, 2000);
  }

  private initForm(): void {
    this.contactForm = new FormGroup({
      name: new FormControl('', [
        Validators.required,
        Validators.minLength(3),
        Validators.pattern(/^[A-Za-z\s]+$/),
      ]),
      email: new FormControl('', [Validators.required, Validators.email]),
      phone: new FormControl('', [Validators.required, Validators.pattern(/^01[0125]\d{8}$/)]),
      message: new FormControl('', [Validators.required, Validators.minLength(10)]),
    });
  }

  private fetchContactData(): void {
    this.genericDataService
      .getContactData()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Error fetching contact data:', err);
          this.isLoading.set(false);
        },
      });
  }

  preventNumbers(event: KeyboardEvent): void {
    const key = event.key;
    if (!isNaN(Number(key)) && key !== ' ') {
      event.preventDefault();
    }
  }

  restrictToLetters(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    // Remove any numbers from the input value
    const filteredValue = value.replace(/[0-9]/g, '');
    if (value !== filteredValue) {
      input.value = filteredValue;
      this.contactForm.get('name')?.setValue(filteredValue);
    }
  }
  RestirctToNumbers(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    // Remove any numbers from the input value
    const filteredValue = value.replace(/[^0-9]/g, '');
    if (value !== filteredValue) {
      input.value = filteredValue;
      this.contactForm.get('phone')?.setValue(filteredValue);
    }
  }

  onMapLoad(): void {
    this.isMapLoading.set(false);
  }

  onImageLoad(): void {
    this.isImageLoading.set(false);
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.formErrors.set(null);
    this.formSuccess.set(null);

    const payload = {
      name: this.contactForm.value.name,
      email: this.contactForm.value.email,
      phone: this.contactForm.value.phone,
      message: this.contactForm.value.message,
    };

    this.contactService.submitContactForm(payload).subscribe({
      next: (response) => {
        if (response.errors) {
          this.formErrors.set(response.errors);
        } else if (response.success) {
          this.alertService.showGeneral({
            title: this.translate.instant('pages.contact.form_success'),
            messages: [
              this.translate.instant('pages.contact.form_success_message'),
              this.translate.instant('pages.contact.form_thanks'),
            ],
            buttonLabel: this.translate.instant('pages.contact.back_to_home'),
            redirectRoute: '/' + this.lang() + '/home',
          });
          this.contactForm.reset();
        }
        this.isSubmitting.set(false);
      },
      error: (err) => {
        console.error('Error submitting contact form:', err);
        this.formErrors.set({
          message: [this.translate.instant('contact.form_error')],
        });
        this.isSubmitting.set(false);
      },
    });
  }

  getDirection(): string {
    return this.translate.currentLang() === 'ar' ? 'rtl' : 'ltr';
  }

  encodeAddress(address: string): string {
    return encodeURIComponent(address)
  }
}