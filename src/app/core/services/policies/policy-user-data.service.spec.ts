import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormBuilder, FormGroup } from '@angular/forms';
import { AuthStorageService, UserData } from '@core/services/auth/auth-storage.service';
import { AuthService } from '@core/services/auth/auth.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { TranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { PolicyUserDataService, UserDataStatus } from './policy-user-data.service';

describe('PolicyUserDataService', () => {
  let service: PolicyUserDataService;
  let fb: FormBuilder;
  let form: FormGroup;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let authStorageSpy: jasmine.SpyObj<AuthStorageService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let translateSpy: jasmine.SpyObj<TranslateService>;

  const baseUser: UserData = {
    id: 42,
    name: 'Ahmed Ali',
    email: 'ahmed@example.com',
    phone: '',
    role: 'user',
    admin_status: 0,
    verify_status: 1,
    deactive_status: 0,
    delete_status: 0,
    created_at: '2026-01-01',
    updated_at: '2026-01-01',
  };

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'isAuthenticated',
      'getUserId',
      'getUserData',
      'updateUserData',
    ]);
    authStorageSpy = jasmine.createSpyObj<AuthStorageService>('AuthStorageService', [
      'saveUserData',
      'getToken',
    ]);
    alertServiceSpy = jasmine.createSpyObj<AlertService>('AlertService', ['showGeneral']);
    translateSpy = jasmine.createSpyObj<TranslateService>('TranslateService', ['instant']);
    translateSpy.instant.and.callFake((key: string) => key);

    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        PolicyUserDataService,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: AuthStorageService, useValue: authStorageSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: TranslateService, useValue: translateSpy },
      ],
    });

    service = TestBed.inject(PolicyUserDataService);
    fb = TestBed.inject(FormBuilder);
    form = fb.group({
      name: [''],
      email: [''],
      phone: [''],
    });
  });

  it('fills user data and disables only populated controls', () => {
    const status = service.fillUserData(form, baseUser);

    expect(status).toEqual({ name: true, email: true, phone: false });
    expect(form.get('name')?.disabled).toBeTrue();
    expect(form.get('email')?.disabled).toBeTrue();
    expect(form.get('phone')?.enabled).toBeTrue();
  });

  it('proceeds immediately when all userDataStatus fields are already true', (done) => {
    authServiceSpy.isAuthenticated.and.returnValue(true);

    service
      .syncUserDataBeforeLead(form, { name: true, email: true, phone: true })
      .subscribe((canProceed) => {
        expect(canProceed).toBeTrue();
        expect(authServiceSpy.updateUserData).not.toHaveBeenCalled();
        done();
      });
  });

  it('updates missing fields with name preserved, keeps sent phone when response row has phone null, and returns true', (done) => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    authServiceSpy.getUserId.and.returnValue('42');
    authServiceSpy.getUserData.and.returnValue(baseUser);
    authServiceSpy.updateUserData.and.returnValue(
      of({ row: { ...baseUser, name: 'Ahmed Ali', phone: null }, success: 'User Updated Successfully' })
    );

    const status: UserDataStatus = service.fillUserData(form, baseUser);
    form.get('phone')?.setValue('01012345678');

    let latestStatus: UserDataStatus | undefined;
    service
      .syncUserDataBeforeLead(form, status, (updated) => {
        latestStatus = updated;
      })
      .subscribe((canProceed) => {
        expect(canProceed).toBeTrue();
        expect(authServiceSpy.updateUserData).toHaveBeenCalledWith(
          { name: 'Ahmed Ali', phone: '01012345678' },
          '42'
        );
        expect(authStorageSpy.saveUserData).toHaveBeenCalledWith(
          jasmine.objectContaining({
            id: 42,
            name: 'Ahmed Ali',
            phone: '01012345678',
          })
        );
        expect(latestStatus).toEqual({ name: true, email: true, phone: true });
        expect(form.get('phone')?.disabled).toBeTrue();
        done();
      });
  });

  it('returns false and shows validation alert when updateUserData fails with 400 or 422', (done) => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    authServiceSpy.getUserId.and.returnValue('42');
    authServiceSpy.updateUserData.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { phone: ['The phone has already been taken.'] } },
          })
      )
    );

    const status = service.fillUserData(form, baseUser);
    form.get('phone')?.setValue('01012345678');

    service.syncUserDataBeforeLead(form, status).subscribe((canProceed) => {
      expect(canProceed).toBeFalse();
      expect(alertServiceSpy.showGeneral).toHaveBeenCalledWith(
        jasmine.objectContaining({
          messages: ['pages.home_form.errors.phone_exist'],
          buttonLabel: 'common.ok',
        })
      );
      done();
    });
  });

  it('returns false and shows generic alert when updateUserData fails with 500', (done) => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    authServiceSpy.getUserId.and.returnValue('42');
    authServiceSpy.updateUserData.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: {} }))
    );

    const status = service.fillUserData(form, baseUser);
    form.get('phone')?.setValue('01012345678');

    service.syncUserDataBeforeLead(form, status).subscribe((canProceed) => {
      expect(canProceed).toBeFalse();
      expect(alertServiceSpy.showGeneral).toHaveBeenCalledWith(
        jasmine.objectContaining({
          messages: ['pages.home_form.errors.user_data_update_failed'],
          buttonLabel: 'common.ok',
        })
      );
      done();
    });
  });

  it('returns false and shows alert when authenticated user has no user_id', (done) => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    authServiceSpy.getUserId.and.returnValue('');

    service
      .syncUserDataBeforeLead(form, { name: false, email: false, phone: false })
      .subscribe((canProceed) => {
        expect(canProceed).toBeFalse();
        expect(authServiceSpy.updateUserData).not.toHaveBeenCalled();
        expect(alertServiceSpy.showGeneral).toHaveBeenCalled();
        done();
      });
  });

  it('skips duplicate alert on 401 when session token was already cleared', (done) => {
    authServiceSpy.isAuthenticated.and.returnValue(true);
    authServiceSpy.getUserId.and.returnValue('42');
    authStorageSpy.getToken.and.returnValue(null);
    authServiceSpy.updateUserData.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    const status = service.fillUserData(form, baseUser);
    form.get('phone')?.setValue('01012345678');

    service.syncUserDataBeforeLead(form, status).subscribe((canProceed) => {
      expect(canProceed).toBeFalse();
      expect(alertServiceSpy.showGeneral).not.toHaveBeenCalled();
      done();
    });
  });
});
