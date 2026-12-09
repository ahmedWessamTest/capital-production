import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

export interface DropdownOption {
  title: string;
  code: string;
  agreed: boolean;
  disabled?: boolean;
}

@Component({
  selector: 'app-custome-drop-menu',
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="relative">
      <!-- Display of the selected item -->
      <div
        class="w-[100%] p-4 rounded-[30px] px-8 h-[73px] cursor-pointer flex justify-between items-center bg-white shadow"
        (click)="toggleDropdown()">
        <span *ngIf="selectedOption() as sel; else placeholder" class="flex gap-4 min-w-0">
          <div class="flex-shrink-0">+</div>
          <div class="min-w-0 truncate">{{ sel.title }}</div>
          <div class=" hidden md:flex flex-1 text-center text-gray-500 min-w-0 truncate">
            ({{ 'dropdown.policy_code_prefix' | translate }} {{ sel.code }})
          </div>
          <div class=" md:hidden flex-1 text-center text-gray-500 min-w-0 truncate">
            ( {{ sel.code }})
          </div>
        </span>
        <ng-template #placeholder>
          {{ 'dropdown.select_option' | translate }}
        </ng-template>
        <svg class="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      <!-- Dropdown options container -->
      <div
        *ngIf="isOpen()"
        class="absolute w-[100%] bg-white rounded-[30px] shadow mt-1 z-10">

        <!-- Scrollable options area -->
        <div class="max-h-[120px] md:max-h-[200px] overflow-y-auto">
          <div *ngIf="isLoading()" class="px-8 py-2 text-center text-gray-500 h-[48px] flex items-center justify-center">
            {{ 'dropdown.loading' | translate }}
          </div>
          <div *ngIf="!isLoading() && options().length === 0" class="px-8 py-2 text-center text-gray-500 h-[48px] flex items-center justify-center">
            {{ 'dropdown.no_policies_available' | translate }}
          </div>
          <ng-container *ngIf="!isLoading() && options().length > 0">
            <ng-container *ngFor="let option of options()">
              <ng-container *ngIf="!option?.disabled">
                <div
                  class="px-8 py-1 md:py-2 hover:bg-gray-100 cursor-pointer h-[40px] md:h-[70px] flex items-center">
                  <div class="flex items-center w-full min-w-0" (click)="selectOption(option)">
                    <div class="text-xl text-green-500 font-bold flex-shrink-0 mr-2">+</div>
                    <div class="font-semibold min-w-0 text-[12px] md:text-[14px] truncate">{{ option.title }}</div>
                    <div class="hidden md:flex text-gray-400 text-sm flex-1 text-center ms-2 min-w-0 truncate">
                      {{ 'dropdown.policy_code_prefix_short' | translate }} "{{ option.code }}"
                    </div>
                    <div class="md:hidden text-gray-400 text-[12px] flex-1 text-center ms-2 min-w-0 truncate">
                      "{{ option.code }}"
                    </div>
                    <label class=" hidden md:flex custom-checkbox-wrapper  gap-2 items-center text-sky-400 text-sm flex-shrink-0 ml-4">
                      {{ 'dropdown.agree_to_terms' | translate }}
                      <input type="checkbox" class="hidden-checkbox" [(ngModel)]="option.agreed" />
                      <span class="styled-checkbox cursor-pointer"></span>
                    </label>
                  </div>
                </div>
              </ng-container>
            </ng-container>
          </ng-container>
        </div>

        <!-- "Add manual policy" fixed at the bottom -->
        <div (click)="onManualPolicyAdd()" *ngIf="!isLoading()" class="w-full p-2 md:p-4 flex items-center gap-4  px-8 cursor-pointer border-t border-gray-200 h-[70px]">
          <div>
            <img src="./assets/icons/plus.png" alt="Add Icon">
          </div>
          <div class="flex cursor-pointer justify-around choose-from-your-policies text-base sm:text-lg md:text-xl flex-1 min-w-0 truncate py-2.5">
            {{ 'dropdown.add_manual_policy' | translate }}
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./custome-drop-menu.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomeDropMenuComponent {
  private translate = inject(TranslateService);

  readonly options = input<DropdownOption[]>([]);
  readonly isLoading = input<boolean>(false);
  readonly selected = output<DropdownOption>();
  readonly manualPolicyAdd = output<void>();

  readonly isOpen = linkedSignal<boolean, boolean>({
    source: this.isLoading,
    computation: (loading, previous) => (loading ? true : (previous?.value ?? false)),
  });

  readonly selectedOption = linkedSignal<DropdownOption[], DropdownOption | undefined>({
    source: this.options,
    computation: () => undefined,
  });

  manualAddOption: DropdownOption = {
    title: 'dropdown.add_manual_policy',
    code: 'MANUAL',
    agreed: false,
  };

  toggleDropdown() {
    this.isOpen.update((open) => !open);
  }

  selectOption(option: DropdownOption) {
    this.options().forEach((opt) => {
      opt.agreed = opt === option;
    });
    this.selectedOption.set(option);
    this.isOpen.set(false);
    this.selected.emit(option);
  }

  onManualPolicyAdd() {
    const manualOption: DropdownOption = {
      title: this.translate.instant(this.manualAddOption.title),
      code: this.manualAddOption.code,
      agreed: this.manualAddOption.agreed,
    };
    this.selectedOption.set(manualOption);
    this.isOpen.set(false);
    this.selected.emit(manualOption);
    this.manualPolicyAdd.emit();
  }
}