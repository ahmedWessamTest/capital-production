import { animate, state, style, transition, trigger, keyframes } from '@angular/animations';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, ElementRef, inject, OnDestroy, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subscription, interval } from 'rxjs';
import { take } from 'rxjs/operators';
import { AlertService, AlertType } from './alert.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-alert',
  imports: [CommonModule, TranslatePipe, FormsModule],
  templateUrl: './alert.component.html',
  styleUrls: ['./alert.component.css'],
  host: {
    '[class.visible]': 'showAlert()',
    '(document:keydown.escape)': 'onEscapeKey($event)',
  },
  animations: [
    trigger('fadeAnimation', [
      state('hidden', style({ opacity: 0, visibility: 'hidden' })),
      state('visible', style({ opacity: 1, visibility: 'visible' })),
      transition('hidden => visible', [animate('250ms ease-out')]),
      transition('visible => hidden', [animate('200ms ease-in')]),
    ]),
    trigger('slideAnimation', [
      state('hidden', style({ opacity: 0, transform: 'translateY(-30px)', visibility: 'hidden' })),
      state('visible', style({ opacity: 1, transform: 'translateY(0)', visibility: 'visible' })),
      transition('hidden => visible', [animate('300ms ease-out')]),
      transition('visible => hidden', [animate('250ms ease-in')]),
    ]),
    trigger('shakeAnimation', [
      state('shake', style({ transform: 'translateX(0)' })),
      transition('* => shake', [
        animate(
          '400ms ease-in-out',
          keyframes([
            style({ transform: 'translateX(0)', offset: 0 }),
            style({ transform: 'translateX(-10px)', offset: 0.2 }),
            style({ transform: 'translateX(10px)', offset: 0.4 }),
            style({ transform: 'translateX(-10px)', offset: 0.6 }),
            style({ transform: 'translateX(10px)', offset: 0.8 }),
            style({ transform: 'translateX(0)', offset: 1.0 }),
          ])
        ),
      ]),
    ]),
  ],
})
export class AlertComponent implements OnInit, OnDestroy {
  private autoCloseTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly document = inject(DOCUMENT);
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);
  private destroyRef = inject(DestroyRef);

  _alertService = inject(AlertService);
  _translateService = inject(TranslateService);
  _elementRef = inject(ElementRef);
  _router = inject(Router);

  showAlert = this._alertService.showAlert;
  alertConfig = this._alertService.alertConfig;
  AlertType = AlertType;

  otpDigits: string[] = ['', '', '', '', '', '']; // legacy, unused
  /** Reset secret: 64-char hex sent by email. */
  readonly otpSecret = signal('');
  readonly errorMessage = signal('');
  readonly shakeState = signal('');
  readonly isVerifying = signal(false);
  readonly resendTimer = signal(0);
  readonly canResend = signal(false);

  readonly isOtpType = computed(() => this.alertConfig()?.alertType === AlertType.OTP);
  readonly isNotificationType = computed(() => this.alertConfig()?.alertType === AlertType.NOTIFICATION);
  readonly isCallRequestType = computed(() => this.alertConfig()?.alertType === AlertType.CALL_REQUEST);
  readonly isGeneralType = computed(() => this.alertConfig()?.alertType === AlertType.GENERAL);

  handleAlertClick(event: Event): void {
    if (this.isNotificationType()) {
      event.stopPropagation();
      this._alertService.hide();
    }
  }

  readonly translatedTitle = computed(() => {
    const config = this.alertConfig();
    if (!config) return '';
    return config.translationKeys?.title
      ? this._translateService.instant(config.translationKeys.title)
      : config.title || '';
  });

  readonly translatedMessages = computed(() => {
    const config = this.alertConfig();
    if (!config) return [];
    if (!config.messages) {
      if (typeof config.translationKeys?.message === 'string' && config.translationKeys.message) {
        return [this._translateService.instant(config.translationKeys.message)];
      }
      return [];
    }
    return config.messages.map((msg, index) =>
      config.translationKeys?.message?.[index]
        ? this._translateService.instant(config.translationKeys.message[index])
        : msg
    );
  });

  readonly translatedButtonLabel = computed(() => {
    const config = this.alertConfig();
    if (!config) return '';
    return config.translationKeys?.buttonLabel
      ? this._translateService.instant(config.translationKeys.buttonLabel)
      : config.buttonLabel || '';
  });

  readonly translatedConfirmText = computed(() => {
    const config = this.alertConfig();
    if (!config) return '';
    return config.translationKeys?.confirmText
      ? this._translateService.instant(config.translationKeys.confirmText)
      : config.confirmText || '';
  });

  readonly translatedCancelText = computed(() => {
    const config = this.alertConfig();
    if (!config) return '';
    return config.translationKeys?.cancelText
      ? this._translateService.instant(config.translationKeys.cancelText)
      : config.cancelText || '';
  });

  readonly translatedEmail = computed(() => {
    const config = this.alertConfig();
    if (!config?.email) return '';
    const [name, domain] = config.email.split('@');
    const maskedName = name.slice(0, 2) + '**';
    return `${maskedName}@${domain}`;
  });

  constructor() {
    effect(() => {
      const visible = this.showAlert();
      if (visible) {
        if (this.isOtpType()) {
          this.startResendTimer();
          this.otpSecret.set('');
          this.errorMessage.set('');
          this.isVerifying.set(false);
        }
      } else {
        this.otpSecret.set('');
        this.errorMessage.set('');
        this.isVerifying.set(false);
      }
    });
  }

  ngOnInit(): void {
    this._alertService.verificationResult$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        if (!result.success) {
          this.errorMessage.set(result.errorMessage || this._translateService.instant('Invalid_OTP'));
          this.otpSecret.set('');
          this.isVerifying.set(false);
          this.triggerShakeAnimation();
        }
      });
  }

  ngOnDestroy(): void {
    if (this.isBrowser && this.document?.body) {
      this.document.body.style.overflow = '';
    }

    this.clearAutoCloseTimer();
    this.timerSub?.unsubscribe();
  }

  private timerSub?: Subscription;

  private startResendTimer(): void {
    const duration = 60;
    this.resendTimer.set(duration);
    this.canResend.set(false);

    // لو فيه تايمر شغال قبل كده، نقفله
    this.timerSub?.unsubscribe();

    this.timerSub = interval(1000).pipe(take(duration)).subscribe(() => {
      this.resendTimer.update((time) => {
        if (time <= 1) {
          this.canResend.set(true);
          this.timerSub?.unsubscribe(); // نوقف التايمر لما يخلص
          return 0;
        }
        return time - 1;
      });
    });
  }



  private setAutoCloseTimerIfNeeded(): void {
    this.clearAutoCloseTimer();

    const config = this.alertConfig();
    if (config?.alertType === AlertType.NOTIFICATION || config?.alertType === AlertType.CALL_REQUEST || config?.alertType === AlertType.GENERAL) {
      this.autoCloseTimer = setTimeout(() => {
        this._alertService.hide();
      }, 2000);
    }
  }

  private clearAutoCloseTimer(): void {
    if (this.autoCloseTimer) {
      clearTimeout(this.autoCloseTimer);
      this.autoCloseTimer = null;
    }
  }

  private trapFocus(element: HTMLElement): void {
    if (!this.isBrowser) return;

    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const otpInputs = Array.from(element.querySelectorAll('input[id^="otp-digit-"]')) as HTMLElement[];

    if (focusableElements.length) {
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      firstElement.focus();

      element.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          if (e.shiftKey && this.document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          } else if (!e.shiftKey && this.document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        } else if (this.isOtpType() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          const activeElement = this.document.activeElement as HTMLElement;
          const currentIndex = otpInputs.indexOf(activeElement);

          if (currentIndex !== -1) {
            if (e.key === 'ArrowLeft') {
              if (currentIndex > 0) {
                otpInputs[currentIndex - 1].focus();
                e.preventDefault();
              }
            } else if (e.key === 'ArrowRight') {
              if (currentIndex < otpInputs.length - 1) {
                otpInputs[currentIndex + 1].focus();
                e.preventDefault();
              }
            }
          }
        }
      });
    }
  }

  onEscapeKey(event: Event): void {
    if (!this.isBrowser) return;

    if (this.showAlert()) {
      const config = this.alertConfig();
      if (config?.disableBackdropClose) return;
      this.handleOutsideAction();
      event.preventDefault();
    }
  }

  onBackdropClick(event: Event): void {
    const config = this.alertConfig();
    if (config?.disableBackdropClose) return;
    if (config?.alertType === AlertType.NOTIFICATION) {
      this._alertService.hide();
    } else if (event.target === event.currentTarget) {
      this.handleOutsideAction();
    }
  }

  private handleOutsideAction(): void {
    const config = this.alertConfig();
    if (config?.alertType === AlertType.NOTIFICATION) {
      this._alertService.hide();
    } else {
      if (config?.onCancel) {
        config.onCancel();
      }
      this._alertService.hide();
    }
  }

  onConfirm() {
    const config = this.alertConfig();
    if (config?.onConfirm) {
      config.onConfirm();
    }
    this._alertService.hide();
  }

  onCancel() {
    const config = this.alertConfig();
    if (config?.onCancel) {
      config.onCancel();
    }
    this._alertService.hide();
  }

  onButtonClick() {
    const config = this.alertConfig();
    if (config?.redirectRoute) {
      this._router.navigateByUrl(config.redirectRoute);
    }
    this._alertService.hide();
  }

  onVerify() {
    const otp = this.otpSecret().trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(otp)) {
      this.errorMessage.set(this._translateService.instant('Invalid_OTP'));
      this.otpSecret.set('');
      this.isVerifying.set(false);
      this.triggerShakeAnimation();
      return;
    }

    this.isVerifying.set(true);

    const config = this.alertConfig();
    if (config?.onVerify) {
      try {
        config.onVerify(otp);
      } catch (_error) {
        this.errorMessage.set(this._translateService.instant('Invalid_OTP'));
        this.otpSecret.set('');
        this.isVerifying.set(false);
        this.triggerShakeAnimation();
      }

      setTimeout(() => {
        if (this.isVerifying()) {
          this.isVerifying.set(false);
        }
      }, 5000);
    } else {
      this.isVerifying.set(false);
    }
  }
  onResend() {
    if (!this.canResend()) return;

    this.errorMessage.set('');
    this.otpSecret.set('');
    this.isVerifying.set(false);

    this.startResendTimer();
    this.canResend.set(false);
    const config = this.alertConfig();
    if (config?.onResend) {
      Promise.resolve().then(() => config.onResend?.());
    }
  }

  triggerShakeAnimation(): void {
    this.shakeState.set('shake');
    setTimeout(() => {
      this.shakeState.set('');
    }, 400);
  }

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;

    if (!/^\d*$/.test(value)) {
      input.value = '';
      this.otpDigits[index] = '';
      return;
    }

    if (value.length > 1) {
      input.value = value.slice(0, 1);
      this.otpDigits[index] = value.slice(0, 1);
    } else {
      this.otpDigits[index] = value;
    }

    if (value && index < 5) {
      const nextInput = this._elementRef.nativeElement.querySelector(`#otp-digit-${index + 1}`);
      if (nextInput) {
        nextInput.focus();
      }
    }
  }

  onBackspace(event: KeyboardEvent, index: number): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '' && index > 0) {
      const prevInput = this._elementRef.nativeElement.querySelector(`#otp-digit-${index - 1}`);
      if (prevInput) {
        prevInput.focus();
      }
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text') || '';
    if (/^\d{6}$/.test(pastedData)) {
      this.otpDigits = pastedData.split('').slice(0, 6);
      const lastInput = this._elementRef.nativeElement.querySelector(`#otp-digit-5`);
      if (lastInput) {
        lastInput.focus();
      }
    }
  }
}