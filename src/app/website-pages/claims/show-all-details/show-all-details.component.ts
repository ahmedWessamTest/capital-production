import { animate, style, transition, trigger } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTranslatePipe } from '@core/pipes/translate.pipe';
import { LanguageService } from '@core/services/language.service';
import {
  PoliciesService,
  PolicyChoicesResponse,
  PolicyCommentsResponse,
} from '@core/services/profile/user-policies.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-show-all-details',

  imports: [CommonModule, RouterModule, TranslatePipe, CustomTranslatePipe],
  templateUrl: './show-all-details.component.html',
  styleUrls: ['./show-all-details.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('0.5s ease-in-out', style({ opacity: 1 })),
      ]),
    ]),
  ],
})
export class ShowAllDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private policiesService = inject(PoliciesService);
  private platformId = inject(PLATFORM_ID);
  private languageService = inject(LanguageService);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);

  readonly policyId = signal<number | null>(null);
  readonly policyType = signal<'medical' | 'motor' | 'building' | 'jop' | 'job' | null>(null);
  readonly policyDetails = signal<PolicyCommentsResponse['policy'] | null>(null);
  readonly policyChoices = signal<PolicyChoicesResponse['policy'] | null>(null);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  currentLang$ = this.languageService.currentLanguage$;

  ngOnInit() {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = params.get('policyId');
        const type = params.get('policyType') as
          | 'medical'
          | 'motor'
          | 'building'
          | 'jop'
          | 'job'
          | null;
        if (
          id &&
          type &&
          ['medical', 'motor', 'building', 'jop', 'job'].includes(type)
        ) {
          this.policyId.set(+id);
          this.policyType.set(type === 'job' ? 'jop' : type);
          this.fetchPolicyDetails();
        } else {
          this.error.set(
            this.translate.instant('pages.show_all_details.errors.invalid_policy')
          );
          this.isLoading.set(false);
        }
      });
  }

  fetchPolicyDetails() {
    const id = this.policyId();
    const type = this.policyType();
    if (!id || !type) return;

    this.policiesService
      .getPolicyWithComments(id, type)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: PolicyCommentsResponse) => {
          this.policyDetails.set(response.policy);
          this.fetchPolicyChoices();
        },
        error: (err) => {
          this.error.set(
            this.translate.instant(
              'pages.show_all_details.errors.load_policy_details'
            )
          );
          this.isLoading.set(false);
          console.error('Error fetching policy details:', err);
        },
      });
  }

  fetchPolicyChoices() {
    const id = this.policyId();
    const type = this.policyType();
    const details = this.policyDetails();
    if (!id || !type || !details) return;
    const insuranceId =
      type === 'medical'
        ? details.medical_insurance_id
        : type === 'motor'
          ? details.motor_insurance_id
          : type === 'jop' || type === 'job'
            ? details.jop_insurance_id
            : details.building_insurance_id;

    this.policiesService
      .getPolicyChoices(insuranceId ?? 0, type)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: PolicyChoicesResponse) => {
          const policyData = (response as unknown as { ploicy?: PolicyChoicesResponse['policy'] }).ploicy || response.policy;
          this.policyChoices.set(policyData);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.error.set(
            this.translate.instant(
              'pages.show_all_details.errors.load_policy_choices'
            )
          );
          this.isLoading.set(false);
          console.error('Error fetching policy choices:', err);
        },
      });
  }

  formatInputDate(date: string | null): Date | null {
    if (!date) return null;
    const dateParts = date.split(/[-/]/);
    let year: number, month: number, day: number;
    if (dateParts[0].length === 4) {
      [year, month, day] = dateParts.map(Number);
    } else if (dateParts[2].length === 4) {
      [day, month, year] = dateParts.map(Number);
    } else {
      return null;
    }
    if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
    const parsedDate = new Date(year, month - 1, day);
    return isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  formatDate(date?: string | null): string {
    const parsedDate = this.formatInputDate(date ?? null);
    if (!parsedDate) return this.translate.instant('pages.show_all_details.na');
    const formattedDay = parsedDate.getDate().toString().padStart(2, '0');
    const formattedMonth = parsedDate.toLocaleString('en-US', {
      month: 'long',
    });
    const formattedYear = parsedDate.getFullYear();
    return `${formattedDay}, ${formattedMonth} ${formattedYear}`;
  }

  getPolicyTypeName(): string {
    const type = this.policyType();
    if (!type) return '';
    return this.translate.instant(`pages.show_all_details.types.${type}`);
  }

  getPolicyCode(): string {
    const details = this.policyDetails();
    const type = this.policyType();
    if (!details || !type) return '';
    return (type === 'medical'
      ? details.medical_insurance_number
      : type === 'motor'
        ? details.motor_insurance_number
        : type === 'jop' || type === 'job'
          ? details.jop_insurance_number
          : details.building_insurance_number) ?? '';
  }

  getStatus(): string {
    const details = this.policyDetails();
    if (!details) return '';
    if (!details.end_date) {
      return (
        this.translate.instant(
          `pages.show_all_details.status.${details.active_status.toLowerCase()}`
        ) || details.active_status
      );
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = this.formatInputDate(details.end_date);
    if (!endDate)
      return this.translate.instant('pages.show_all_details.status.expired');
    return endDate >= today
      ? this.translate.instant('pages.show_all_details.status.running')
      : this.translate.instant('pages.show_all_details.status.expired');
  }

  getStatusDotClass(): string {
    const details = this.policyDetails();
    if (!details) return 'bg-gray-600';
    if (!details.end_date) {
      const status = details.active_status.toLowerCase();
      switch (status) {
        case 'requested':
          return 'bg-blue-600';
        case 'pending':
          return 'bg-orange-300';
        case 'confirmed':
          return 'bg-[#30B479]';
        case 'canceled':
          return 'bg-red-600';
        default:
          return 'bg-gray-600';
      }
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = this.formatInputDate(details.end_date);
    if (!endDate) return 'bg-red-600';
    return endDate >= today ? 'bg-[#30B479]' : 'bg-red-600';
  }

  isExpiringSoon(): boolean {
    const details = this.policyDetails();
    if (!details || !details.end_date) return false;
    const endDate = this.formatInputDate(details.end_date);
    if (!endDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tenDaysFromNow = new Date(today);
    tenDaysFromNow.setDate(today.getDate() + 10);
    return (
      endDate >= today &&
      endDate <= tenDaysFromNow &&
      this.getStatus() ===
      this.translate.instant('pages.show_all_details.status.running')
    );
  }

  getPolicyDetailsFields(): { label: string; value: string }[] {
    const details = this.policyDetails();
    const type = this.policyType();
    if (!details || !type) return [];

    const fieldsToExclude = [
      'id',
      'policy_id',
      'created_at',
      'updated_at',
      'created_date',
      'updated_date',
      'start_date',
      'end_date',
      'medical_insurance_id',
      'motor_insurance_id',
      'building_insurance_id',
      'jop_insurance_id',
      'comments',
      'admin_building_insurance_number',
      'admin_medical_insurance_number',
      'admin_motor_insurance_number',
      'active_status',
      "total_month_money",
      "expire_notification"
    ];

    const formattedDetails = Object.entries(details)
      .filter(([key, value]) => {
        return (
          value != null &&
          !fieldsToExclude.includes(key) &&
          !key.toLowerCase().includes('id') &&
          !key.toLowerCase().includes('date')
        );
      })
      .map(([key, value]) => {
        let label = this.translate.instant(
          `pages.show_all_details.labels.${key}`,
          {
            default: key
              .replace(/_/g, ' ')
              .replace(/\b\w/g, (char) => char.toUpperCase()),
          }
        );
        let formattedValue =
          typeof value === 'string' ? value : JSON.stringify(value);

        if (key === 'duration') {
          formattedValue = this.translate.instant(
            value === '1'
              ? 'pages.show_all_details.duration.singular'
              : 'pages.show_all_details.duration.plural',
            { count: value }
          );
        }
        if (key === 'active_status') {
          label = this.translate.instant(
            'pages.show_all_details.labels.status'
          );
        }

        return {
          label,
          value:
            formattedValue ||
            this.translate.instant('pages.show_all_details.na'),
        };
      });

    return formattedDetails;
  }

  isHttpUrl(value: unknown): boolean {
    return typeof value === 'string' && value.startsWith('http');
  }
}
