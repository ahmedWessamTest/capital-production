import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { AuthStorageService, UserData } from '@core/services/auth/auth-storage.service';
import { AuthService } from '@core/services/auth/auth.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { TranslateService } from '@ngx-translate/core';
import { catchError, map, Observable, of, tap } from 'rxjs';

export type UserDataStatus = Record<'name' | 'email' | 'phone', boolean>;

const USER_DATA_FIELDS: readonly (keyof UserDataStatus)[] = ['name', 'email', 'phone'];

@Injectable({
  providedIn: 'root',
})
export class PolicyUserDataService {
  private authService = inject(AuthService);
  private authStorage = inject(AuthStorageService);
  private alertService = inject(AlertService);
  private translate = inject(TranslateService);

  /**
   * Patches personal info fields from stored user data and disables populated controls.
   */
  fillUserData(claimForm: FormGroup, userData: UserData | null): UserDataStatus {
    if (!userData) {
      return { name: false, email: false, phone: false };
    }

    claimForm.patchValue({
      name: userData.name || '',
      email: userData.email || '',
      phone: userData.phone || '',
    });

    const status: UserDataStatus = {
      name: !!userData.name,
      email: !!userData.email,
      phone: !!userData.phone,
    };

    USER_DATA_FIELDS.forEach((field) => {
      const control = claimForm.get(field);
      if (status[field] && control) {
        control.disable();
      }
    });

    return status;
  }

  /**
   * Updates missing authenticated user fields before lead creation.
   * Emits `true` if the flow may proceed, or `false` after displaying an error alert.
   */
  syncUserDataBeforeLead(
    claimForm: FormGroup,
    userDataStatus: Record<string, boolean>,
    onStatusUpdated?: (status: UserDataStatus) => void
  ): Observable<boolean> {
    const hasMissingFields = USER_DATA_FIELDS.some((field) => !userDataStatus[field]);
    if (!hasMissingFields || !this.authService.isAuthenticated()) {
      return of(true);
    }

    const userId = this.authService.getUserId();
    if (!userId) {
      console.error('Cannot update user data: authenticated user has no user_id.');
      this.showUpdateErrorAlert(null);
      return of(false);
    }

    const payload: Partial<Record<keyof UserDataStatus, string>> = {};
    const existingUserData = this.authService.getUserData();

    USER_DATA_FIELDS.forEach((field) => {
      if (!userDataStatus[field]) {
        const value = String(claimForm.get(field)?.value ?? '').trim();
        if (value) {
          payload[field] = value;
        }
      }
    });

    if (Object.keys(payload).length === 0) {
      return of(true);
    }

    // Backend updateprofile/{id} clears `name` to null if omitted from the JSON body.
    if (!payload.name) {
      const currentName = String(
        claimForm.get('name')?.value ?? existingUserData?.name ?? ''
      ).trim();
      if (currentName) {
        payload.name = currentName;
      }
    }

    return this.authService.updateUserData(payload, userId).pipe(
      tap((res) => {
        const currentStoredUser = this.authService.getUserData();
        const responseUser =
          res?.['user'] && typeof res['user'] === 'object'
            ? res['user']
            : res?.['row'] && typeof res['row'] === 'object'
              ? res['row']
              : null;

        const nonNullResponseFields: Record<string, unknown> = {};
        if (responseUser) {
          for (const [key, val] of Object.entries(responseUser)) {
            if (val !== null && val !== undefined) {
              nonNullResponseFields[key] = val;
            }
          }
        }

        if (currentStoredUser || responseUser) {
          const updatedUserData: UserData = {
            ...(currentStoredUser ?? ({ id: Number(userId) } as UserData)),
            ...nonNullResponseFields,
            ...payload,
          };
          this.authStorage.saveUserData(updatedUserData);
          const updatedStatus = this.fillUserData(claimForm, updatedUserData);
          onStatusUpdated?.(updatedStatus);
        }
      }),
      map(() => true),
      catchError((err: unknown) => {
        console.error('Error while updating user data before lead creation:', err);
        this.showUpdateErrorAlert(err);
        return of(false);
      })
    );
  }

  private showUpdateErrorAlert(err: unknown): void {
    if (err instanceof HttpErrorResponse && err.status === 401 && !this.authStorage.getToken()) {
      // errorInterceptor already cleared the session and navigated to the login page.
      return;
    }

    const messages = this.extractErrorMessages(err);
    this.alertService.showGeneral({
      messages,
      buttonLabel: this.translate.instant('common.ok'),
    });
  }

  private extractErrorMessages(err: unknown): string[] {
    const httpErr = err as { status?: number; error?: { errors?: Record<string, unknown>; message?: string; error?: string } } | null;
    const payload = httpErr?.error;
    const messages: string[] = [];

    if (payload?.errors && typeof payload.errors === 'object') {
      if (payload.errors['email']) {
        messages.push(this.translate.instant('pages.home_form.errors.email_exist'));
      }
      if (payload.errors['phone']) {
        messages.push(this.translate.instant('pages.home_form.errors.phone_exist'));
      }
      for (const [key, val] of Object.entries(payload.errors)) {
        if (key === 'email' || key === 'phone') continue;
        const text = Array.isArray(val) ? val[0] : val;
        if (typeof text === 'string' && text.trim()) {
          messages.push(text.trim());
        }
      }
    }

    if (messages.length === 0) {
      const detail =
        (typeof payload?.message === 'string' && payload.message.trim()) ||
        (typeof payload?.error === 'string' && payload.error.trim()) ||
        '';

      messages.push(this.translate.instant('pages.home_form.errors.user_data_update_failed'));
      if (detail) {
        messages.push(detail);
      }
    }

    return messages;
  }
}
