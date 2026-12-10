import {
  animate,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@core/services/auth/auth.service';
import { LanguageService } from '@core/services/language.service';
import {
  PoliciesService,
  UserPoliciesResponse,
} from '@core/services/profile/user-policies.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { CarouselModule } from "ngx-owl-carousel-o";

@Component({
  selector: 'app-user-policies',

  imports: [CommonModule, RouterModule, TranslatePipe, CarouselModule],
  templateUrl: './user-policies.component.html',
  styleUrls: ['./user-policies.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fadeInOut', [
      state('loading', style({ opacity: 0.7 })),
      state('loaded', style({ opacity: 1 })),
      transition('loading => loaded', [animate('0.5s ease-in')]),
      transition('loaded => loading', [animate('0.3s ease-out')]),
    ]),
  ],
})
export class UserPoliciesComponent implements OnInit {
  private policiesService = inject(PoliciesService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private languageService = inject(LanguageService);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);

  readonly activeTab = signal<'current' | 'previous'>('current');
  readonly policies = signal<UserPoliciesResponse>({
    user: null,
    medical: [],
    motor: [],
    building: [],
    jop: [],
  });
  readonly isLoading = signal(true);
  readonly policyTypes = ['medical', 'motor', 'building', 'jop'] as const;
  currentLang$ = this.languageService.currentLanguage$;
  readonly lang = this.languageService.currentLanguage;

  readonly expiringSoonCount = computed(() => {
    const p = this.policies();
    return [
      ...p.medical.filter(
        (policy) =>
          this.isExpiringSoon(policy.end_date) &&
          this.getPolicyStatus('medical', policy) === 'Running'
      ),
      ...p.motor.filter(
        (policy) =>
          this.isExpiringSoon(policy.end_date) &&
          this.getPolicyStatus('motor', policy) === 'Running'
      ),
      ...p.building.filter(
        (policy) =>
          this.isExpiringSoon(policy.end_date) &&
          this.getPolicyStatus('building', policy) === 'Running'
      ),
      ...p.jop.filter(
        (policy) =>
          this.isExpiringSoon(policy.end_date) &&
          this.getPolicyStatus('jop', policy) === 'Running'
      ),
    ].length;
  });

  readonly allPoliciesSorted = computed(() => {
    const p = this.policies();
    const tab = this.activeTab();
    const allPolicies = [
      ...p.medical.map((item) => ({ ...item, type: 'medical' as const })),
      ...p.motor.map((item) => ({ ...item, type: 'motor' as const })),
      ...p.building.map((item) => ({ ...item, type: 'building' as const })),
      ...p.jop.map((item) => ({ ...item, type: 'jop' as const })),
    ];

    const filtered = allPolicies.filter((policy) => {
      const isCanceled = policy.active_status === 'canceled';
      const isPending = policy.active_status === 'pending';
      const isRequested = policy.active_status === 'requested';
      const isConfirmed = policy.active_status === 'confirmed';

      const endDate = this.formatInputDate(policy.end_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (tab === 'current') {
        return (
          isPending ||
          isRequested ||
          (isConfirmed && endDate !== null && endDate >= today)
        );
      } else {
        return (
          !isPending &&
          !isRequested &&
          (
            isCanceled ||
            (endDate !== null && endDate < today) ||
            (isConfirmed && !endDate)
          )
        );
      }
    });

    return filtered.sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
      const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
      return dateB.getTime() - dateA.getTime();
    });
  });

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      if (!this.authService.isAuthenticated()) {
        this.router.navigate(['/', this.languageService.getCurrentLanguage()]);
        return;
      }
      this.fetchPolicies();
    }
  }

  fetchPolicies() {
    const userId = +this.authService.getUserId();
    if (!userId) {
      this.isLoading.set(false);
      return;
    }
    this.isLoading.set(true);
    this.policiesService
      .getUserPolicies(userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.policies.set(data);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      });
  }

  switchTab(tab: 'current' | 'previous') {
    this.activeTab.set(tab);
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

  formatDisplayDate(date: string | null): string {
    const parsedDate = this.formatInputDate(date);
    if (!parsedDate) return this.translate.instant('pages.user_policies.na');
    const formattedDay = parsedDate.getDate().toString().padStart(2, '0');
    const formattedMonth = parsedDate.toLocaleString('en-US', {
      month: 'long',
    });
    const formattedYear = parsedDate.getFullYear();
    return `${formattedDay}, ${formattedMonth} ${formattedYear}`;
  }

  isExpiringSoon(date: string | null): boolean {
    const endDate = this.formatInputDate(date);
    if (!endDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tenDaysFromNow = new Date(today);
    tenDaysFromNow.setDate(today.getDate() + 10);
    return endDate >= today && endDate <= tenDaysFromNow;
  }

  getAllPoliciesSorted() {
    return this.allPoliciesSorted();
  }

  getPolicyStatus(
    type: 'medical' | 'motor' | 'building' | 'jop',
    policy: { active_status?: string; end_date: string | null }
  ): string {
    const isCanceled = policy.active_status === 'canceled';
    const isPending = policy.active_status === 'pending';
    const isRequested = policy.active_status === 'requested';
    const isConfirmed = policy.active_status === 'confirmed';
    const endDate = this.formatInputDate(policy.end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isCanceled)
      return this.translate.instant('pages.user_policies.status.canceled');
    if (isPending)
      return this.translate.instant('pages.user_policies.status.pending');
    if (isRequested)
      return this.translate.instant('pages.user_policies.status.requested');
    if (isConfirmed) this.translate.instant('pages.user_policies.status.confirmed');
    if (!endDate || endDate < today)
      return this.translate.instant('pages.user_policies.status.expired');
    return this.translate.instant('pages.user_policies.status.running');
  }

  getPolicyTypeName(type: 'medical' | 'motor' | 'building' | 'jop'): string {
    return this.translate.instant(`pages.user_policies.types.${type}`);
  }

  getPolicyCode(
    policy: {
      medical_insurance_number?: string;
      motor_insurance_number?: string;
      building_insurance_number?: string;
      jop_insurance_number?: string;
    },
    type: 'medical' | 'motor' | 'building' | 'jop'
  ): string {
    return (type === 'medical'
      ? policy.medical_insurance_number
      : type === 'motor'
        ? policy.motor_insurance_number
        : type === 'building'
          ? policy.building_insurance_number
          : policy.jop_insurance_number) ?? '';
  }
}
