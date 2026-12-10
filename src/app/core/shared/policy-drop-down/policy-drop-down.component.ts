import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

export interface GovernorateOption {
  id: string | number;
  name: string;
  code?: string;
  en_name?: string;
  ar_name?: string;
  [key: string]: unknown;
}

@Component({
  selector: 'app-policy-drop-down',
  imports: [CommonModule, TranslatePipe],
  templateUrl: './policy-drop-down.component.html',
  styleUrls: ['./policy-drop-down.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PolicyDropDownComponent {
  private elementRef = inject(ElementRef);
  public translate = inject(TranslateService);

  readonly placeholder = input<string>('Select Option');
  readonly governorates = input<GovernorateOption[]>([]);
  readonly displayProperty = input<string>('name');
  readonly valueProperty = input<string>('id');
  readonly selectedValue = input<unknown>(null);
  readonly showError = input<boolean>(false);

  readonly selected = output<GovernorateOption>();
  readonly focused = output<void>();

  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly filteredGovernorates = linkedSignal<GovernorateOption[]>(() =>
    this.governorates()?.length ? [...this.governorates()] : []
  );

  readonly selectedGovernorate = linkedSignal<GovernorateOption | null>(() => {
    const value = this.selectedValue();
    const govs = this.governorates();
    if (!value || !govs?.length) return null;
    const vp = this.valueProperty();
    return govs.find((gov) => gov[vp] === value || gov.id === value || gov === value) ?? null;
  });

  readonly isDropdownOpen = signal(false);
  readonly searchValue = signal('');
  readonly hasData = computed(() => (this.governorates()?.length ?? 0) > 0);

  constructor() {
    effect(() => {
      const gov = this.selectedGovernorate();
      if (gov && !this.isDropdownOpen()) {
        this.searchValue.set(this.getDisplayValue(gov));
      }
    });
  }

  onDocumentClick(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isDropdownOpen.set(false);
      if (!this.selectedGovernorate() && this.searchValue()) {
        this.searchValue.set('');
      }
    }
  }

  onEscapeKey(_event: KeyboardEvent) {
    this.isDropdownOpen.set(false);
    if (!this.selectedGovernorate() && this.searchValue()) {
      this.searchValue.set('');
    }
  }

  onSelectedValueClick() {
    this.isDropdownOpen.set(true);
    this.filteredGovernorates.set([...this.governorates()]);
    setTimeout(() => {
      const inputEl = this.searchInput();
      if (inputEl) {
        inputEl.nativeElement.focus();
        this.searchValue.set('');
      }
    });
  }

  toggleDropdown() {
    const nextOpen = !this.isDropdownOpen();
    this.isDropdownOpen.set(nextOpen);
    if (nextOpen) {
      this.filteredGovernorates.set([...this.governorates()]);
      if (this.selectedGovernorate()) {
        this.searchValue.set('');
      }
      setTimeout(() => {
        const inputEl = this.searchInput();
        if (inputEl) {
          inputEl.nativeElement.focus();
        }
      });
    }
  }

  onInputFocus() {
    this.focused.emit();
    this.isDropdownOpen.set(true);
    if (!this.searchValue() || this.selectedGovernorate()) {
      this.filteredGovernorates.set([...this.governorates()]);
    }
  }

  onInputChange(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const val = inputEl.value;
    this.searchValue.set(val);
    if (!val) {
      this.selectedGovernorate.set(null);
    }
    this.filteredGovernorates.set(
      this.governorates().filter((gov) =>
        this.getDisplayValue(gov).toLowerCase().includes(val.toLowerCase())
      )
    );
    this.isDropdownOpen.set(true);
  }

  selectGovernorate(governorate: GovernorateOption) {
    this.selectedGovernorate.set(governorate);
    this.searchValue.set(this.getDisplayValue(governorate));
    this.selected.emit(governorate);
    this.isDropdownOpen.set(false);
  }

  clearSelection() {
    this.selectedGovernorate.set(null);
    this.searchValue.set('');
    this.filteredGovernorates.set([...this.governorates()]);
    this.selected.emit({} as GovernorateOption);
    this.isDropdownOpen.set(false);
  }

  getDisplayValue(governorate: GovernorateOption): string {
    return this.translate.currentLang() === 'ar'
      ? governorate.ar_name || governorate.name
      : governorate.en_name || governorate.name;
  }

  getSelectedDisplayValue(): string {
    return this.searchValue();
  }

  isSelected(governorate: GovernorateOption): boolean {
    const vp = this.valueProperty();
    return this.selectedGovernorate()?.[vp] === governorate[vp];
  }

  getButtonClasses(governorate: GovernorateOption): string {
    const baseClasses =
      'px-3 py-2 cursor-pointer rounded-full border text-sm font-medium transition-all duration-200 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-300';
    return this.isSelected(governorate)
      ? `${baseClasses} bg-blue-500 text-white border-blue-500 shadow-md`
      : `${baseClasses} bg-white text-gray-700 border-gray-300 hover:bg-blue-50 hover:border-blue-300`;
  }

  trackByFn = (index: number, item: GovernorateOption): unknown => {
    const vp = this.valueProperty();
    return item[vp] ?? item.id ?? index;
  };
}