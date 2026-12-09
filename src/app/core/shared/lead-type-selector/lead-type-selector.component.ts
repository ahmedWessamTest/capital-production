import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

export interface LeadTypeOption {
  value: string;
  translationKey: string;
}

export interface LeadTypeConfig {
  title?: string;
  subtitle?: string;
  description?: string;
  nextButtonText?: string;
  options: LeadTypeOption[];
}

@Component({
  selector: 'app-lead-type-selector',
  imports: [TranslatePipe, CommonModule],
  templateUrl: './lead-type-selector.component.html',
  styleUrl: './lead-type-selector.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeadTypeSelectorComponent {
  readonly config = input.required<LeadTypeConfig>();
  readonly selectedValue = input<string | null>(null);
  readonly disabled = input<boolean>(false);
  readonly componentId = input<string>('lead-type-choice');
  readonly radioGroupName = input<string>('leadType');

  readonly selectionChange = output<string>();
  readonly nextClick = output<string>();

  readonly internalSelectedValue = linkedSignal(() => this.selectedValue());

  onSelectionChange(value: string): void {
    this.internalSelectedValue.set(value);
    this.selectionChange.emit(value);
  }

  onNextClick(): void {
    const val = this.internalSelectedValue();
    if (val) {
      this.nextClick.emit(val);
    }
  }

  trackByValue(index: number, option: LeadTypeOption): string {
    return option.value;
  }
}
