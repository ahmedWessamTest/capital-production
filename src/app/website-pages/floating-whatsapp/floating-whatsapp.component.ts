import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { UpdatedGenericDataService } from '@core/services/updated-general.service';

@Component({
  selector: 'app-whatsapp-float',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      href="https://wa.me/{{ contactData()?.whatsapp }}"
      target="_blank"
      rel="noopener noreferrer"
      class="whatsapp-float start-0"
      aria-label="Contact us on WhatsApp"
    >
      <img
        src="whatsapp.png"
        alt=""
        class="whatsapp-icon"
        aria-hidden="true"
      />
    </a>
  `,
  styles: [
    `
      .whatsapp-float {
        position: fixed;
        bottom: 30px;

        z-index: 1000;
        transition: transform 0.3s ease-in-out;
      }

      .whatsapp-icon {
        width: 100px;
        height: 100px;
        border-radius: 50%;
        object-fit: cover;
      }

      .whatsapp-float:hover {
        transform: scale(1.1);
      }

      @media (max-width: 768px) {
        .whatsapp-icon {
          width: 60px;
          height: 60px;
        }
      }
    `,
  ],
})
export class WhatsappFloatComponent {
  private genericDataService = inject(UpdatedGenericDataService);
  private readonly contactResponse = toSignal(this.genericDataService.getContactData());
  readonly contactData = computed(() => this.contactResponse()?.contact ?? null);
}