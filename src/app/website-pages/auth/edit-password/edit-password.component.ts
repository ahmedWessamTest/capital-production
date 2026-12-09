import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ProfileService } from '@core/services/profile/profile.service';
import { AuthService } from '@core/services/auth/auth.service';
import { LanguageService } from '@core/services/language.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { AsyncPipe, CommonModule } from '@angular/common';
import { take } from 'rxjs'; // Import take operator

@Component({
  selector: 'app-edit-password-page',

  imports: [CommonModule, ReactiveFormsModule, TranslatePipe],
  templateUrl: './edit-password.component.html',
  styleUrl: './edit-password.component.css',
  animations: [
    trigger('imageAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.8)' }),
        animate('700ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
      ]),
    ]),
    trigger('shake', [
      transition('idle => shake', [
        animate('50ms', style({ transform: 'translateX(-10px)' })),
        animate('100ms', style({ transform: 'translateX(10px)' })),
        animate('100ms', style({ transform: 'translateX(-10px)' })),
        animate('100ms', style({ transform: 'translateX(10px)' })),
        animate('50ms', style({ transform: 'translateX(0)' })),
      ]),
    ]),
    trigger('skeletonAnimation', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-in', style({ opacity: 1 })),
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0 })),
      ]),
    ]),
    trigger('formAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }), // Slight translate for a subtle effect
        animate('500ms 300ms ease-in', style({ opacity: 1, transform: 'translateY(0)' })), // Delay to sync with skeleton fade-out
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0, transform: 'translateY(10px)' })),
      ]),
    ]),
  ],
})
export class EditPasswordPageComponent implements OnInit {
  private _fb = inject(FormBuilder);
  private _profileService = inject(ProfileService);
  private _authService = inject(AuthService);
  private _router = inject(Router);
  private _languageService = inject(LanguageService);
  private _alertService = inject(AlertService);
  private _translateService = inject(TranslateService);

  currentLang$ = this._languageService.currentLanguage$;
  passwordForm!: FormGroup;
  isUpdating = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  isLoading = signal(true); // Added for skeleton loader
  requiresCurrentPassword = signal(true);
  shakeState = signal('idle');
  formSubmitted = signal(false); // Added for form validation state

  constructor() {
    this.passwordForm = this._fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    }, { validator: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    const cachedUser = this._authService.getUserData();
    this.updateCurrentPasswordRequirement(cachedUser?.local_password_at);

    this._profileService.getUserData().pipe(take(1)).subscribe({
      next: (res) => {
        this.updateCurrentPasswordRequirement(res.user?.local_password_at);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private updateCurrentPasswordRequirement(localPasswordAt: string | null | undefined): void {
    const requiresCurrent = localPasswordAt !== null;
    this.requiresCurrentPassword.set(requiresCurrent);
    const control = this.passwordForm.get('currentPassword');
    if (!control) return;

    if (requiresCurrent) {
      control.setValidators([Validators.required]);
    } else {
      control.clearValidators();
      control.setValue('');
    }
    control.updateValueAndValidity();
  }

  /**
   * Custom validator to check if new password and confirm password match.
   */
  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;

    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  /**
   * Handles the submission of the password update form.
   */
  onPasswordSubmit(): void {
    this.formSubmitted.set(true); // Mark form as submitted
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) {
      this.errorMessage.set(this._translateService.instant('pages.edit-password.errors.form-invalid'));
      this.triggerShakeAnimation();
      this.clearMessagesAfterDelay();
      return;
    }

    this.isUpdating.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const newPassword = this.passwordForm.get('newPassword')?.value;
    const confirmPassword = this.passwordForm.get('confirmPassword')?.value;
    const currentPassword = this.passwordForm.get('currentPassword')?.value;

    const payload: { current_password?: string; password: string; password_confirmation: string } = {
      password: newPassword,
      password_confirmation: confirmPassword,
    };
    if (this.requiresCurrentPassword() && currentPassword) {
      payload.current_password = currentPassword;
    }

    this._profileService.updatePassword(payload).subscribe({
      next: (response) => {
        this.successMessage.set(this._translateService.instant('pages.edit-password.success.update'));
        this._alertService.showNotification({
          title: this._translateService.instant('pages.edit-password.success.update-title'),
          message: this._translateService.instant('pages.edit-password.success.update'),
        });
        this.isUpdating.set(false);
        this.clearMessagesAfterDelay();
        // Backend revokes older JWTs after a password change: discard the old
        // token and require a fresh sign-in.
        setTimeout(() => {
          let lang = '';
          this.currentLang$.pipe(take(1)).subscribe((next) => (lang = next));
          this._authService.logout();
          this._router.navigate(['/', lang, 'login']);
        }, 2000);
      },
      error: (error) => {
        console.error('Error updating password:', error);
        const backendError =
          error.error?.errors?.current_password?.[0] ||
          error.error?.errors?.password?.[0] ||
          error.error?.message;
        const message = backendError || this._translateService.instant('pages.edit-password.errors.update-failed');
        this.errorMessage.set(message);
        this._alertService.showNotification({
          title: this._translateService.instant('pages.edit-password.errors.update-failed-title'),
          message,
        });
        this.isUpdating.set(false);
        this.triggerShakeAnimation();
        this.clearMessagesAfterDelay();
      },
      complete: () => {
        setTimeout(() => {
          this._alertService.hide();
        }, 2000)
      }
    });
  }

  /**
   * Navigates back to the profile page.
   */
  goBackToProfile(): void {
    let lang = '';
    this.currentLang$.pipe(take(1)).subscribe((next) => (lang = next));
    this._router.navigate(['/', lang, 'profile']);
  }

  /**
   * Triggers the shake animation for form errors.
   */
  triggerShakeAnimation() {
    this.shakeState.set('shake');
    setTimeout(() => {
      this.shakeState.set('idle');
    }, 500);
  }

  /**
   * Clears success/error messages after a delay.
   */
  private clearMessagesAfterDelay(): void {
    setTimeout(() => {
      this.errorMessage.set(null);
      this.successMessage.set(null);
    }, 5000); // Clear messages after 5 seconds
  }
}
