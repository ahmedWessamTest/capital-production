import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-heading',
  imports: [CommonModule],
  templateUrl: './heading.component.html',
  styleUrl: './heading.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeadingComponent {
  readonly className = input<string>('');
  readonly headingText = input<string>('');
  readonly showStartSvg = input<boolean>(true);
  readonly showEndSvg = input<boolean>(true);
}
