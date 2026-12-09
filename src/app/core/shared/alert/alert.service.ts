import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

export enum AlertType {
  NOTIFICATION = 'NOTIFICATION',
  CONFIRMATION = 'CONFIRMATION',
  OTP = 'OTP',
  CALL_REQUEST = 'CALL_REQUEST',
  GENERAL = 'GENERAL'
}

export interface AlertConfig {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  imagePath?: string;
  secondaryImagePath?: string;
  alertType: AlertType;
  email?: string;
  dangerBtn?:boolean;
  disableBackdropClose?: boolean;
  translationKeys?: {
    title?: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    buttonLabel?: string;
  };
  messages?: string[];
  buttonLabel?: string;
  redirectRoute?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  onDismiss?: () => void;
  onVerify?: (otp: string) => void;
  onResend?: () => void;
}

@Injectable({
  providedIn: 'root',
})
export class AlertService {
  private readonly _showAlert = signal<boolean>(false);
  private readonly _alertConfig = signal<AlertConfig | null>(null);
  private verificationResultSubject$ = new Subject<{success: boolean, errorMessage?: string}>();
  public verificationResult$ = this.verificationResultSubject$.asObservable();

  readonly showAlert = this._showAlert.asReadonly();
  readonly alertConfig = this._alertConfig.asReadonly();

  setVerificationResult(success: boolean, errorMessage?: string) {
    this.verificationResultSubject$.next({ success, errorMessage });
  }

  showNotification(config: Omit<AlertConfig, 'alertType' | 'cancelText'>) {
    this.show({
      ...config,
      alertType: AlertType.NOTIFICATION,
      onCancel: config.onDismiss,
    });
  }

  showConfirmation(config: Omit<AlertConfig, 'alertType'>) {
    this.show({
      ...config,
      alertType: AlertType.CONFIRMATION,
    });
    
  }

  // showCallRequest(config: Omit<AlertConfig, 'alertType'>) {
  //   this.show({
  //     ...config,
  //     alertType: AlertType.CALL_REQUEST,
  //   });
  // }

  showCallRequest(config: Omit<AlertConfig, 'alertType'>) {
    this.show({
      ...config,
      alertType: AlertType.CALL_REQUEST,
      onDismiss: () => config.onDismiss ?? (()=>this.hide())
    });
  }
  
  onButtonClick() {
    const config = this._alertConfig();
    if (config?.onDismiss) {
      config.onDismiss();
    }
    this.hide();
  }

  showGeneral(config: Omit<AlertConfig, 'alertType'>) {
    this.show({
      ...config,
      alertType: AlertType.GENERAL,
    });
  }

  show(config: AlertConfig) {
    this._alertConfig.set(config);
    this._showAlert.set(true);
  }

  hide() {
    this._showAlert.set(false);
    this._alertConfig.set(null);
  }

  showOtp(config: Omit<AlertConfig, 'alertType'>) {
    this._alertConfig.set({ ...config, alertType: AlertType.OTP });
    this._showAlert.set(true);
  }
}