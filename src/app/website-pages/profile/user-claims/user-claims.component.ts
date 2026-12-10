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
  ClaimsService,
  UserClaimsResponse,
} from '@core/services/profile/user-claims.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-user-claims',

  imports: [CommonModule, RouterModule, TranslatePipe],
  templateUrl: './user-claims.component.html',
  styleUrls: ['./user-claims.component.css'],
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
export class UserClaimsComponent implements OnInit {
  private claimsService = inject(ClaimsService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private _languageService = inject(LanguageService);
  private destroyRef = inject(DestroyRef);
  public translate = inject(TranslateService);

  readonly activeTab = signal<'open' | 'closed'>('open');
  readonly claims = signal<UserClaimsResponse>({
    user: null,
    medical: [],
    motor: [],
    building: [],
    jop: [],
  });
  readonly isLoading = signal(true);
  readonly claimTypes = ['medical', 'motor', 'building', 'jop'] as const;
  readonly lang = this._languageService.currentLanguage;
  currentLang$ = this._languageService.currentLanguage$;

  readonly pendingCount = computed(() => {
    const c = this.claims();
    return [
      ...c.medical.filter((claim) => claim.status === 'pending' || claim.status === 'requested'),
      ...c.motor.filter((claim) => claim.status === 'pending' || claim.status === 'requested'),
      ...c.building.filter((claim) => claim.status === 'pending' || claim.status === 'requested'),
      ...c.jop.filter((claim) => claim.status === 'pending' || claim.status === 'requested'),
    ].length;
  });

  readonly allClaimsSorted = computed(() => {
    const c = this.claims();
    const tab = this.activeTab();
    const allClaims = [
      ...c.medical.map((item) => ({ ...item, type: 'medical' as const })),
      ...c.motor.map((item) => ({ ...item, type: 'motor' as const })),
      ...c.building.map((item) => ({ ...item, type: 'building' as const })),
      ...c.jop.map((item) => ({ ...item, type: 'jop' as const })),
    ];

    const filtered = allClaims.filter((claim) => {
      const isOpen = claim.status === 'pending' || claim.status === 'requested';
      return tab === 'open'
        ? isOpen
        : claim.status === 'confirmed' || claim.status === 'canceled' || claim.status === 'expired';
    });

    return filtered.sort((a, b) => {
      const dateA = this.formatInputDate(a.created_at) || new Date(0);
      const dateB = this.formatInputDate(b.created_at) || new Date(0);
      return dateB.getTime() - dateA.getTime();
    });
  });

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      if (!this.authService.isAuthenticated()) {
        this.router.navigate(['/', this._languageService.getCurrentLanguage()]);
        return;
      }
      this.fetchClaims();
    }
  }

  fetchClaims() {
    const userId = +this.authService.getUserId();
    if (!userId) {
      this.isLoading.set(false);
      return;
    }
    this.isLoading.set(true);
    this.claimsService
      .getUserClaims(userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.claims.set(data);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      });
  }

  switchTab(tab: 'open' | 'closed') {
    this.activeTab.set(tab);
  }

  formatInputDate(date: string | null): Date | null {
    if (!date) return null;

    // Try parsing as ISO date first
    let parsedDate = new Date(date);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate;
    }

    // Fallback to existing logic for YYYY-MM-DD or DD-MM-YYYY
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
    parsedDate = new Date(year, month - 1, day);
    return isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  formatDisplayDate(date: string | null): string {
    const parsedDate = this.formatInputDate(date);
    if (!parsedDate) return 'N/A';
    const formattedDay = parsedDate.getDate().toString().padStart(2, '0');
    const formattedMonth = parsedDate.toLocaleString('en-US', {
      month: 'long',
    });
    const formattedYear = parsedDate.getFullYear();
    return `${formattedDay}, ${formattedMonth} ${formattedYear}`;
  }

  getAllClaimsSorted() {
    return this.allClaimsSorted();
  }

  getClaimStatus(claim: { status: string }): string {
    return this.translate.instant(`pages.claims.status.${claim.status}`);
  }

  getClaimTypeName(type: 'medical' | 'motor' | 'building' | 'jop'): string {
    return this.translate.instant(`pages.claims.types.${type}`);
  }

  getClaimCode(
    claim: { claim_number: string },
    _type: 'medical' | 'motor' | 'building' | 'jop'
  ): string {
    return claim.claim_number;
  }
}
