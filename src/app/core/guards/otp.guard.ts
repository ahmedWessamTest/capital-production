import { LanguageService } from './../services/language.service';
// src/app/core/guards/otp-time.guard.ts
import { Injectable, inject } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth/auth.service'; // Assuming AuthService holds the timestamp

@Injectable({
  providedIn: 'root',
})
export class OtpTimeGuard implements CanActivate {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly languageService = inject(LanguageService);

  canActivate(
    _route: ActivatedRouteSnapshot,
    _state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    const otpVerifiedTimestamp = this.authService.getOtpVerifiedTime();
    const threeMinutes = 10 * 60 * 1000; // reset secret lifetime: 10 minutes (backend contract)
    let currentLang = '';
    this.languageService.currentLanguage$.subscribe((lang) => {
      currentLang = lang
    }); // Get the current language
    if (otpVerifiedTimestamp) {
      const currentTime = Date.now();
      const timeElapsed = currentTime - otpVerifiedTimestamp;

      if (timeElapsed <= threeMinutes) {
        // User is within the 3-minute window, allow access
        return true;
      } else {
        // More than 3 minutes have passed
        this.authService.clearOtpVerificationTime(); // Clear the timestamp as it's expired
        return this.router.createUrlTree(['/', currentLang, 'forgot-password']);
      }
    } else {
      // OTP verification timestamp not found (e.g., user tried to directly access, or session expired)
      return this.router.createUrlTree(['/', currentLang, 'forgot-password']);
    }
  }
}