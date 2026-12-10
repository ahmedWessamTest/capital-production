import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, EMPTY, from, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { AuthStorageService, UserData } from './auth-storage.service';
import { LanguageService } from '../language.service';
import { API_CONFIG } from '../../conf/api.config';
import { isPlatformBrowser } from '@angular/common';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, User } from '@angular/fire/auth';

export interface ILogin {
  email: string;
  password: string;
}

export interface IRegister {
  name: string;
  email: string;
  phone: string;
}

interface AuthResponse {
  access_token: string;
  expires_in?: number;
  token_type?: string;
  user?: UserData;
  [key: string]: unknown;
}

// Interfaces for specific API responses if they differ
interface ForgotPasswordResponse {
  success?: string; // Backend might send 'success' or 'error' message
  error?: string;
  message?: string; // General message
}

interface ResetPasswordResponse {
  success?: string;
  error?: string;
  message?: string;
}
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private _http = inject(HttpClient);
  private auth: Auth = inject(Auth);
  private baseUrl = API_CONFIG.BASE_URL;
  private authStorage = inject(AuthStorageService);
  private _router = inject(Router);
  private _languageService = inject(LanguageService);
  private platformId = inject(PLATFORM_ID);

  private resetEmail = '';
  private resetOtp = '';
  private readonly OTP_VERIFIED_TIMESTAMP_KEY = 'otpVerifiedTimestamp';

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private generateNonce(length = 32): string {
    const charset =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const randomValues = new Uint8Array(length);
    crypto.getRandomValues(randomValues);
    return Array.from(randomValues)
      .map(value => charset[value % charset.length])
      .join('');
  }

  private readonly isAuthenticatedValue = signal<boolean>(this.checkAuthStatus());
  signInWithGoogle(): Observable<AuthResponse | { error: string }> {
    if (!this.isBrowser) {
      return of({ error: 'Google sign-in is only available in the browser.' });
    }

    const rawNonce = this.generateNonce();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ nonce: rawNonce });

    return from(signInWithPopup(this.auth, provider)).pipe(
      switchMap(result => {
        const sendData = new FormData();
        const idToken = GoogleAuthProvider.credentialFromResult(result)?.idToken || '';
        sendData.append('provider', 'google');
        if (idToken) {
          sendData.append('identity_token', idToken);
        }
        sendData.append('nonce', rawNonce);

        return this._http.post<AuthResponse>(
          `${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.LOGIN_GOOGLE}`,
          sendData
        ).pipe(
          tap(response => {
            if (response.access_token) {
              const expiresIn = response.expires_in || 24 * 60 * 60;
              this.authStorage.saveToken(response.access_token, expiresIn);

              if (response.user) {
                this.authStorage.saveUserData(response.user);
              }

              this.isAuthenticatedValue.set(true);
            }
          })
        );
      }),
      catchError(err => {
        console.error('Google Sign-In error:', err);
        return of({ error: 'Failed to sign in with Google' });
      })
    );

  }

  login(data: ILogin): Observable<AuthResponse> {
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('password', data.password);

    return this._http
      .post<AuthResponse>(`${this.baseUrl}${API_CONFIG.AUTH.LOGIN}`, formData)
      .pipe(
        tap((response) => {
          if (response.access_token) {
            // Default expiration to 24 hours if not provided by backend
            const expiresIn = response.expires_in || 24 * 60 * 60;
            this.authStorage.saveToken(response.access_token, expiresIn);

            // Save user data to local storage
            if (response.user) {
              this.authStorage.saveUserData(response.user);
            }

            this.isAuthenticatedValue.set(true);
          }
        })
      );
  }
  setPassword(data: ILogin): Observable<AuthResponse> {
    const formData = new FormData();

    formData.append('user_id', this.getUserData()?.id.toString() || '');
    formData.append('password', data.password);
    return this._http
      .post<AuthResponse>(`${this.baseUrl}${API_CONFIG.AUTH.SET_PASS}`, formData);
  }

  private generateTemporaryPassword(): string {
    const chars =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
    const bytes = new Uint8Array(16);
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      globalThis.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  }

  register(data: IRegister): Observable<AuthResponse> {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    formData.append('password', this.generateTemporaryPassword());

    return this._http
      .post<AuthResponse>(`${this.baseUrl}${API_CONFIG.AUTH.REGISTER}`, formData)
      .pipe(
        tap((response: AuthResponse) => {
          if (response && response.user) {
            this.authStorage.saveUserData(response.user);
            if (response.access_token) {
              this.authStorage.saveToken(
                response.access_token,
                response.expires_in || 24 * 60 * 60
              );
              this.isAuthenticatedValue.set(true);
            } else {
              this.isAuthenticatedValue.set(false);
            }
          }
        })
      );
  }
  logout(): Observable<{ success: boolean }> {
    this.authStorage.logout();
    this.isAuthenticatedValue.set(false);

    this.clearResetEmail();
    this.clearResetOtp();
    this.clearOtpVerificationTime();

    let lang = '';
    this._languageService.currentLanguage$.subscribe((next) => (lang = next));
    this._router.navigate(['/', lang]);
    this.logoutFromGoogle();
    return of({ success: true });
  }
  logoutFromGoogle(): Observable<void> {
    if (this.isBrowser) {
      return from(signOut(this.auth));
    }
    return EMPTY
  }
  get CurrentGoogleUser(): User | null {
    return this.auth.currentUser;
  }
  isAuthenticated(): boolean {
    return this.isAuthenticatedValue();
  }

  getToken(): string | null {
    return this.authStorage.getToken();
  }

  authenticationState() {
    return this.isAuthenticatedValue.asReadonly();
  }

  private checkAuthStatus(): boolean {
    return !!this.authStorage.getToken();
  }

  getUserData(): UserData | null {
    return this.authStorage.getUserData();
  }

  getUserId(): string {
    return (
      this.authStorage.getUserData()?.id?.toString() ||
      this.authStorage.getUserIdFromToken() ||
      ''
    );
  }

  // --- Password Reset Flow Methods ---

  sendOTp(email: string): Observable<ForgotPasswordResponse> { // Explicitly type response
    const formData = new FormData();
    formData.append('email', email);

    return this._http.post<ForgotPasswordResponse>(`${this.baseUrl}${API_CONFIG.AUTH.FORGET_PASSWORD}`, formData);
  }

  resetPassword(data: { password: string; password_confirmation: string; otp?: string }): Observable<ResetPasswordResponse> { // Explicitly type response
    const formData = new FormData();
    const emailToUse = this.getResetEmail();
    if (!emailToUse) {
      console.error('Reset password email is not set in AuthService.');
      return of({ error: 'Reset email not found', message: 'Please start the password reset process again.' });
    }

    formData.append('email', emailToUse); // Use the stored email
    formData.append('password', data.password);
    formData.append('password_confirmation', data.password_confirmation);
    formData.append('reset_code', (data.otp || this.getResetOtp()).trim().toLowerCase()); // Use stored OTP if not provided in data

    return this._http.post<ResetPasswordResponse>(`${this.baseUrl}${API_CONFIG.AUTH.RESET_PASSWORD}`, formData)
      .pipe(
        // Backend answers HTTP 200 with an 'error' key for an invalid/expired code.
        switchMap((res) =>
          res?.error
            ? throwError(() => ({ error: { message: res.error } }))
            : of(res)
        ),
        tap(() => {
          // Clear all reset-related data after successful password reset
          this.clearResetEmail();
          this.clearResetOtp();
          this.clearOtpVerificationTime(); // Clear OTP timestamp after successful password reset
        })
      );
  }

  // --- Helper Methods for Password Reset State (In-Memory for resetEmail/resetOtp, LocalStorage for Timestamp) ---

  storeResetEmail(email: string): void {
    this.resetEmail = email; // Stored in-memory, as per your original code
  }

  getResetEmail(): string {
    return this.resetEmail; // Retrieves from in-memory
  }

  clearResetEmail(): void {
    this.resetEmail = ''; // Clears in-memory
  }

  storeResetOtp(otp: string): void {
    this.resetOtp = otp; // Stored in-memory, as per your original code
  }

  getResetOtp(): string {
    return this.resetOtp; // Retrieves from in-memory
  }

  clearResetOtp(): void {
    this.resetOtp = ''; // Clears in-memory
  }

  storeOtpVerificationTime(): void {
    if (this.isBrowser) { // Ensure running in browser before localStorage operation
      localStorage.setItem(this.OTP_VERIFIED_TIMESTAMP_KEY, Date.now().toString());
    }
  }

  getOtpVerifiedTime(): number | null {
    if (this.isBrowser) { // Ensure running in browser before localStorage operation
      const storedTime = localStorage.getItem(this.OTP_VERIFIED_TIMESTAMP_KEY);
      return storedTime ? parseInt(storedTime, 10) : null;
    }
    return null;
  }

  clearOtpVerificationTime(): void {
    if (this.isBrowser) { // Ensure running in browser before localStorage operation
      localStorage.removeItem(this.OTP_VERIFIED_TIMESTAMP_KEY);
    }
  }

  // Helper to get current language for redirects
  getCurrentLang(): string {
    return this._languageService.getCurrentLanguage();
  }

  updateUserData(
    data: FormData | Record<string, unknown>,
    userId?: string | number
  ): Observable<Record<string, unknown>> {
    const allowedFields = ['name', 'phone', 'email', 'gender', 'birth_date'] as const;
    const raw: Record<string, unknown> =
      data instanceof FormData ? Object.fromEntries(data.entries()) : { ...data };

    if (raw['fullName'] && !raw['name']) {
      raw['name'] = raw['fullName'];
    }
    if (raw['phoneNumber'] && !raw['phone']) {
      raw['phone'] = raw['phoneNumber'];
    }

    const resolvedId = userId ?? raw['user_id'] ?? this.getUserId();
    const targetId = resolvedId !== undefined && resolvedId !== null ? String(resolvedId).trim() : '';
    if (!targetId) {
      return throwError(() => new HttpErrorResponse({ status: 400, statusText: 'Missing user ID' }));
    }

    const payload: Record<string, unknown> = {};
    for (const field of allowedFields) {
      const value = raw[field];
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        payload[field] = typeof value === 'string' ? value.trim() : value;
      }
    }

    return this._http
      .post<Record<string, unknown>>(`${this.baseUrl}${API_CONFIG.AUTH.UPDATE_USER_DATA}/${targetId}`, payload)
      .pipe(
        switchMap((res) =>
          res?.['error'] || res?.['errors'] || res?.['status'] === false || res?.['success'] === false
            ? throwError(() => new HttpErrorResponse({ error: res, status: 422 }))
            : of(res)
        )
      );
  }
}