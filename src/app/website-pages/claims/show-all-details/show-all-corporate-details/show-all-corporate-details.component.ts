import { CorporateDetailsService, corporateEndPoints, EmpLoyeesData } from '@core/services/policies/corporate-details.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CarouselModule } from "ngx-owl-carousel-o";
import { LanguageService } from '@core/services/language.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AlertService } from '@core/shared/alert/alert.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-show-all-corporate-details-compoent',
  imports: [CommonModule, CarouselModule, RouterLink, TranslatePipe, FormsModule],
  templateUrl: './show-all-corporate-details.component.html',
  styleUrl: './show-all-corporate-details.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowAllCorporateDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private corporateDetailsService = inject(CorporateDetailsService);
  private languageService = inject(LanguageService);
  private alertService = inject(AlertService);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);

  readonly itemsPerPage = signal(5);
  readonly currentPage = signal(1);
  readonly searchTerm = signal('');
  readonly policyUnits = signal<EmpLoyeesData[]>([]);
  readonly policyId = signal<string>('');
  readonly skeletonRows = Array(2);
  readonly policyType = signal<string>('');
  readonly maxUnits = signal<number | null>(null);
  readonly loading = signal(true);
  readonly sortDirection = signal<'asc' | 'desc' | ''>('asc');
  currentLang$ = this.languageService.currentLanguage$;

  readonly filteredList = computed(() => {
    const term = this.searchTerm().toLowerCase();
    return this.policyUnits().filter((unit) =>
      unit.name.toLowerCase().includes(term)
    );
  });

  readonly paginatedList = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage();
    return this.filteredList().slice(start, start + this.itemsPerPage());
  });

  readonly totalPages = computed(() =>
    Math.ceil(this.filteredList().length / this.itemsPerPage())
  );

  readonly itemsPerPageOptions = computed(() => {
    const total = this.policyUnits().length;
    if (total < 5) return [total];

    const maxLimit = Math.min(total, 20);
    const options: number[] = [];
    for (let i = 5; i <= maxLimit; i += 5) {
      options.push(i);
    }

    if (total <= 20 && total % 5 !== 0) {
      options.push(total);
    }

    return options;
  });

  ngOnInit() {
    this.policyId.set(this.route.snapshot.paramMap.get('policyId')!);
    this.policyType.set(this.route.snapshot.paramMap.get('policyType')!);
    this.loadUnits();
  }

  loadUnits() {
    const corporateType = ('company-' + this.policyType()) as corporateEndPoints;
    this.loading.set(true);
    this.corporateDetailsService
      .getCorporateUnit(corporateType, this.policyId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          const unitsData = res.empolyeepolicy;
          if (unitsData.length > 0) {
            this.maxUnits.set(unitsData[0].company_employee_number);
          }
          this.policyUnits.set(res.empolyeepolicy);
          this.loading.set(false);
          const options = this.itemsPerPageOptions();
          if (options.length) {
            this.itemsPerPage.set(options[0]);
          }
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  sortByUsername() {
    const dir = this.sortDirection();
    if (dir === '' || dir === 'desc') {
      this.sortDirection.set('asc');
      this.policyUnits.update((units) =>
        [...units].sort((a, b) => a.name.localeCompare(b.name))
      );
    } else {
      this.sortDirection.set('desc');
      this.policyUnits.update((units) =>
        [...units].sort((a, b) => b.name.localeCompare(a.name))
      );
    }
  }

  onDelete(userId: number) {
    this.alertService.showConfirmation({
      messages: [this.translate.instant('pages.show_all_details.delete_alert.are_you_sure')],
      confirmText: this.translate.instant('pages.show_all_details.delete_alert.yes_delete'),
      cancelText: this.translate.instant('common.cancel'),
      imagePath: 'common/after-remove.webp',
      onConfirm: () => {
        this.deleteUser(userId);
      },
    });
  }

  deleteUser(userId: number): void {
    const corporateType = ('company-' + this.policyType()) as corporateEndPoints;
    this.corporateDetailsService
      .deleteCorporateUnit(corporateType, userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.policyUnits.update((units) => units.filter((unit) => unit.id !== userId));
          }
        },
      });
  }

  getStartIndex(): number {
    return this.filteredList().length === 0 ? 0 : (this.currentPage() - 1) * this.itemsPerPage() + 1;
  }

  getEndIndex(): number {
    return Math.min(this.currentPage() * this.itemsPerPage(), this.filteredList().length);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((p) => p + 1);
    }
  }

  prevPage() {
    if (this.currentPage() > 1) {
      this.currentPage.update((p) => p - 1);
    }
  }

  updateItemsPerPage(newLimit: number) {
    this.itemsPerPage.set(+newLimit);
    this.currentPage.set(1);
  }

  trackByPolicyUnit(index: number, item: EmpLoyeesData): number | string {
    return item.id ?? index;
  }
}
