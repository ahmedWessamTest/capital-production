
import { Component, HostListener, OnInit, OnDestroy, ChangeDetectorRef, Inject, PLATFORM_ID } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { LanguageService } from '../../core/services/language.service';
import { AuthService } from '../../core/services/auth/auth.service';
import { NotificationService } from '@core/services/policies/notification.service';
import { ContactData, UpdatedGenericDataService } from '@core/services/updated-general.service';
import { PhoneFormatPipe } from '@core/pipes/phone-format.pipe';

interface SocialMediaConfigItem {
  key: keyof Pick<ContactData, 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'whatsapp'>;
  ariaLabel: string;
  path: string;
  urlPrefix?: string;
}

interface SocialLink {
  key: string;
  url: string;
  ariaLabel: string;
  path: string;
}

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
  standalone: true,
  imports: [CommonModule, TranslateModule, RouterLink, RouterLinkActive,PhoneFormatPipe]
})
export class NavbarComponent implements OnInit, OnDestroy {
  isDropdownOpen =  false;

  isMenuOpen = false;
  isLanguageMenuOpen = false;
  isProfileMenuOpen = false;
  isMobileMenuOpen = false;
  isTabletMenuOpen = false;
  isMobileInsuranceOpen = false;
  isMobileProfileOpen = false;
  isScrolled = false;
  currentLanguage = 'EN';
  contactData: ContactData | null = null;
  socialLinks: SocialLink[] = [];

  private readonly socialMediaConfig: SocialMediaConfigItem[] = [
    {
      key: 'facebook',
      ariaLabel: 'Visit our Facebook page',
      path: 'M6 2H18C20.2091 2 22 3.79086 22 6V18C22 20.2091 20.2091 22 18 22H15.2V14.3H17.8L18.2 11.3H15.2V9.4C15.2 8.53 15.44 7.94 16.69 7.94H18.3V5.25C18.02 5.21 17.07 5.13 15.96 5.13C13.64 5.13 12.05 6.55 12.05 9.15V11.3H9.45V14.3H12.05V22H6C3.79086 22 2 20.2091 2 18V6C2 3.79086 3.79086 2 6 2Z'
    },
    {
      key: 'instagram',
      ariaLabel: 'Visit our Instagram page',
      path: 'M6 2H18C20.2091 2 22 3.79086 22 6V18C22 20.2091 20.2091 22 18 22H6C3.79086 22 2 20.2091 2 18V6C2 3.79086 3.79086 2 6 2ZM9 5.5H15C16.933 5.5 18.5 7.067 18.5 9V15C18.5 16.933 16.933 18.5 15 18.5H9C7.067 18.5 5.5 16.933 5.5 15V9C5.5 7.067 7.067 5.5 9 5.5ZM9.2 7C7.98497 7 7 7.98497 7 9.2V14.8C7 16.015 7.98497 17 9.2 17H14.8C16.015 17 17 16.015 17 14.8V9.2C17 7.98497 16.015 7 14.8 7H9.2ZM12 8.7C10.1775 8.7 8.7 10.1775 8.7 12C8.7 13.8225 10.1775 15.3 12 15.3C13.8225 15.3 15.3 13.8225 15.3 12C15.3 10.1775 13.8225 8.7 12 8.7ZM12 10.2C12.9941 10.2 13.8 11.0059 13.8 12C13.8 12.9941 12.9941 13.8 12 13.8C11.0059 13.8 10.2 12.9941 10.2 12C10.2 11.0059 11.0059 10.2 12 10.2ZM15.5 7.6C15.0029 7.6 14.6 8.00294 14.6 8.5C14.6 8.99706 15.0029 9.4 15.5 9.4C15.9971 9.4 16.4 8.99706 16.4 8.5C16.4 8.00294 15.9971 7.6 15.5 7.6Z'
    },
    {
      key: 'twitter',
      ariaLabel: 'Visit our X Twitter page',
      path: 'M6 2H18C20.2091 2 22 3.79086 22 6V18C22 20.2091 20.2091 22 18 22H6C3.79086 22 2 20.2091 2 18V6C2 3.79086 3.79086 2 6 2ZM18.12 5.75H16L12.51 9.75L9.49 5.75H5.11L10.34 12.59L5.38 18.25H7.5L11.33 13.88L14.67 18.25H18.94L13.49 11.05L18.12 5.75ZM16.43 16.98H15.25L7.59 6.95H8.85L16.43 16.98Z'
    },
    {
      key: 'linkedin',
      ariaLabel: 'Visit our LinkedIn page',
      path: 'M6 2H18C20.2091 2 22 3.79086 22 6V18C22 20.2091 20.2091 22 18 22H6C3.79086 22 2 20.2091 2 18V6C2 3.79086 3.79086 2 6 2ZM8.5 17.5H6.5V10H8.5V17.5ZM7.5 8.5C6.95 8.5 6.5 8.05 6.5 7.5C6.5 6.95 6.95 6.5 7.5 6.5C8.05 6.5 8.5 6.95 8.5 7.5C8.5 8.05 8.05 8.5 7.5 8.5ZM17.5 17.5H15.5V13.75C15.5 12.5 15 11.95 14 11.95L12 12V17.5H10V10L14 9.9C15.7 9.9 17.5 10.9 17.5 13.7V17.5Z'
    },
    {
      key: 'whatsapp',
      ariaLabel: 'Contact us on WhatsApp',
      urlPrefix: 'https://wa.me/',
      path: 'M6 2H18C20.2091 2 22 3.79086 22 6V18C22 20.2091 20.2091 22 18 22H6C3.79086 22 2 20.2091 2 18V6C2 3.79086 3.79086 2 6 2ZM12.05 5.9C8.74 5.9 6.05 8.59 6.05 11.9C6.05 13.08 6.39 14.18 6.98 15.11L6.18 18.02L9.17 17.24C10.06 17.73 11.03 17.99 12.05 17.99C15.36 17.99 18.05 15.3 18.05 11.99C18.05 8.68 15.36 5.9 12.05 5.9ZM12.05 16.95C11.12 16.95 10.22 16.7 9.43 16.23L9.24 16.12L7.47 16.58L7.94 14.86L7.82 14.66C7.31 13.84 7.04 12.89 7.04 11.9C7.04 9.14 9.29 6.89 12.05 6.89C14.81 6.89 17.06 9.14 17.06 11.9C17.06 14.66 14.81 16.95 12.05 16.95ZM14.8 13.15C14.65 13.07 13.91 12.71 13.77 12.66C13.63 12.61 13.53 12.58 13.43 12.73C13.33 12.88 13.04 13.22 12.95 13.32C12.86 13.42 12.78 13.43 12.63 13.36C12.48 13.28 12 13.13 11.43 12.62C10.99 12.23 10.69 11.74 10.6 11.59C10.51 11.44 10.59 11.36 10.67 11.29C10.74 11.22 10.82 11.11 10.9 11.02C10.97 10.93 11 10.87 11.05 10.77C11.1 10.67 11.07 10.58 11.04 10.51C11 10.43 10.7 9.69 10.57 9.39C10.45 9.1 10.32 9.14 10.23 9.13C10.14 9.13 10.04 9.12 9.94 9.12C9.84 9.12 9.68 9.16 9.54 9.31C9.4 9.46 9.01 9.83 9.01 10.57C9.01 11.31 9.55 12.02 9.63 12.12C9.7 12.22 10.69 13.74 12.2 14.39C12.56 14.55 12.84 14.64 13.06 14.71C13.42 14.82 13.75 14.81 14.01 14.77C14.3 14.73 14.9 14.41 15.02 14.06C15.14 13.71 15.14 13.41 15.11 13.35C15.07 13.29 14.95 13.22 14.8 13.15Z'
    }
  ];
  expiringPoliciesCount: number = 0;
  pendingClaimsCount: number = 0;
  private contactDataSubscription: Subscription = new Subscription();
  private languageSubscription: Subscription = new Subscription();
  aboutDownload: any;

  // Enhanced scroll handling to prevent flickering
  private lastScrollY = 0;
  private scrollDirection: 'up' | 'down' | 'none' = 'none';
  private hideThreshold = 200; // Scroll down distance before hiding
  private showThreshold = 100; // Scroll up distance before showing
  private ticking = false;
  private scrollBuffer = 20; // Buffer to prevent small scroll changes from triggering state changes
  private isTransitioning = false; // Prevent state changes during transitions
  private stateChangeDelay = 100; // Delay before allowing next state change

  constructor(
    private router: Router,
    public languageService: LanguageService,
    public authService: AuthService,
    private notificationService: NotificationService,
    private cdr: ChangeDetectorRef,
    private genericDataService: UpdatedGenericDataService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    // Initialize scroll position only in browser
    if (isPlatformBrowser(this.platformId)) {
      this.initializeScrollState();
    }

    // Language subscription
    this.languageSubscription = this.languageService.currentLanguage$.subscribe(lang => {
      this.currentLanguage = lang.toUpperCase();
      this.cdr.detectChanges();
    });

    // Contact data subscription
    this.contactDataSubscription = this.genericDataService.contactData$.subscribe(data => {
      console.log('Received contactData:', data); // Debug log
      if (data && data.contact) {
        this.contactData = data.contact;
        this.updateSocialLinks();
        console.log(this.contactData);
        console.log(this.contactData);
        this.cdr.detectChanges();
      }
      if(isPlatformBrowser(this.platformId)){
        localStorage.setItem('contactData', JSON.stringify(this.contactData));
        console.log("data", this.contactData);
      }
    });

    // Fetch contact data if not already loaded
    this.genericDataService.getContactData().subscribe({
      error: err => console.error('Contact data fetch error:', err) // Debug error
    });

    // Get number of policies expiring soon
    this.notificationService.checkExpiringPoliciesOnInit().subscribe(count => {
      this.expiringPoliciesCount = count;
      this.cdr.detectChanges();
    });

    this.genericDataService.getAboutDownload().subscribe(data => {
      this.aboutDownload = data;

      if(isPlatformBrowser(this.platformId)){
        localStorage.setItem('aboutDownload', JSON.stringify(this.aboutDownload));
        console.log("data", this.aboutDownload);
      }
      this.aboutDownload = data.elwinsh_link;
      console.log("winch",this.aboutDownload)
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.languageSubscription.unsubscribe();
    this.contactDataSubscription.unsubscribe();
  }

  private updateSocialLinks(): void {
    if (!this.contactData) {
      this.socialLinks = [];
      return;
    }

    this.socialLinks = this.socialMediaConfig
      .filter(item => Boolean(this.contactData?.[item.key]))
      .map(item => {
        const value = this.contactData![item.key];
        const url = item.urlPrefix && !value.startsWith('http')
          ? `${item.urlPrefix}${value}`
          : value;
        return {
          key: item.key,
          url,
          ariaLabel: item.ariaLabel,
          path: item.path
        };
      });
  }

  private initializeScrollState(): void {
    this.lastScrollY = this.getCurrentScrollY();
    this.isScrolled = this.lastScrollY > this.hideThreshold;
    this.cdr.detectChanges();
  }

  private getCurrentScrollY(): number {
    if (isPlatformBrowser(this.platformId)) {
      return Math.max(0, window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0);
    }
    return 0; // Return 0 for server-side rendering
  }

  private updateScrollState(): void {
    // Prevent updates during transitions to avoid flickering
    if (this.isTransitioning) {
      return;
    }

    const currentScrollY = this.getCurrentScrollY();
    const scrollDifference = currentScrollY - this.lastScrollY;

    // Only process significant scroll changes to prevent micro-adjustments
    if (Math.abs(scrollDifference) < this.scrollBuffer) {
      return;
    }

    // Determine scroll direction
    const newDirection: 'up' | 'down' | 'none' = scrollDifference > 0 ? 'down' : scrollDifference < 0 ? 'up' : 'none';
    
    // Only update if direction actually changed significantly
    if (newDirection !== 'none') {
      this.scrollDirection = newDirection;
    }

    const wasScrolled = this.isScrolled;
    let shouldUpdateState = false;

    // Logic for hiding navbar (scrolling down)
    if (this.scrollDirection === 'down' && currentScrollY > this.hideThreshold && !this.isScrolled) {
      this.isScrolled = true;
      shouldUpdateState = true;
    }
    // Logic for showing navbar (scrolling up or at top)
    else if ((this.scrollDirection === 'up' && currentScrollY < this.lastScrollY - this.showThreshold) || currentScrollY <= 50) {
      if (this.isScrolled) {
        this.isScrolled = false;
        shouldUpdateState = true;
      }
    }

    // Always show when at the very top
    if (currentScrollY <= 10 && this.isScrolled) {
      this.isScrolled = false;
      shouldUpdateState = true;
    }

    // Only update if state actually changed
    if (shouldUpdateState && wasScrolled !== this.isScrolled) {
      this.isTransitioning = true;
      this.cdr.detectChanges();
      
      // Allow next state change after delay
      setTimeout(() => {
        this.isTransitioning = false;
      }, this.stateChangeDelay);
    }

    this.lastScrollY = currentScrollY;
  }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll(): void {
    if (isPlatformBrowser(this.platformId) && !this.ticking) {
      this.ticking = true;
      
      requestAnimationFrame(() => {
        this.updateScrollState();
        this.ticking = false;
      });
    }
  }

  // Reset scroll state method
  resetScrollState(): void {
    this.isScrolled = false;
    this.lastScrollY = 0;
    this.scrollDirection = 'none';
    this.isTransitioning = false;
    this.cdr.detectChanges();
  }

  getAddress(): string {
    if (!this.contactData) return '';
    return this.currentLanguage === 'en' 
      ? this.contactData.en_address 
      : this.contactData.ar_address;
  }

  callPhone(phoneNumber: string | undefined): void {
    if (!phoneNumber) return;
    if (isPlatformBrowser(this.platformId)) {
      window.location.href = `tel:${phoneNumber}`;
    }
  }

  sendEmail(email: string | undefined): void {
    if (!email) return;
    if (isPlatformBrowser(this.platformId)) {
      window.location.href = `mailto:${email}`;
    }
  }

  selectLanguage(lang: string): void {
    const langCode = lang.toLowerCase();
    console.log(langCode);
    this.languageService.changeLanguage(langCode === 'en' ? 'ar' : 'en', this.router.url);
    this.isLanguageMenuOpen = false;
  }

  toggleMenu(event: Event): void {
    event.preventDefault();
    this.isMenuOpen = !this.isMenuOpen;
    this.isLanguageMenuOpen = false;
    this.isProfileMenuOpen = false;
  }
  
  selectLanguage2(lang: string): void {
    const langCode = lang.toLowerCase();
    this.languageService.changeLanguage(langCode, this.router.url);
    this.isLanguageMenuOpen = false;
  }
  
  toggleLanguageMenu(event: Event): void {
    event.stopPropagation();
    this.isLanguageMenuOpen = !this.isLanguageMenuOpen;
    this.isMenuOpen = false;
    this.isProfileMenuOpen = false;
  }

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.isProfileMenuOpen = !this.isProfileMenuOpen;
    this.isMenuOpen = false;
    this.isLanguageMenuOpen = false;
  }

  selectOption(option: string): void {    
    this.isMenuOpen = false;
    this.isTabletMenuOpen = false;
  }
  
  getEncodedAddress(): string {
    const address = this.getAddress();
    return encodeURIComponent(address);
  }
  
  selectProfileOption(option: string): void {
    const lang = this.currentLanguage.toLowerCase();
    switch (option) {
      case 'my-policies':
        this.router.navigate([`/${lang}/policies`]);
        break;
      case 'my-claims':
        this.router.navigate([`/${lang}/claims`]);
        break;
      case 'profile':
        this.router.navigate([`/${lang}/profile`]);
        break;
      case 'logout':
        this.authService.logout().subscribe(() => {
          this.router.navigate([`/${lang}/login`]);
        });
        break
        case "notification":
          this.router.navigate([`/${lang}/notifications`]);
        break;
    }
    this.isProfileMenuOpen = false;
    this.isMobileProfileOpen = false;
    this.closeMobileMenu();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    this.isMobileInsuranceOpen = false;
    this.isMobileProfileOpen = false;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
    this.isMobileInsuranceOpen = false;
    this.isMobileProfileOpen = false;
  }

  toggleTabletMenu(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.isTabletMenuOpen = !this.isTabletMenuOpen;
  }

  redirect(): void {
    const lang = this.currentLanguage.toLowerCase();
    this.router.navigate([`/${lang}/${lang === 'en' ? 'english-blogs' : 'arabic-blogs'}`]);
  }

  toggleMobileInsuranceMenu(): void {
    this.isMobileInsuranceOpen = !this.isMobileInsuranceOpen;
    this.isMobileProfileOpen = false;
  }

  toggleMobileProfileMenu(): void {
    this.isMobileProfileOpen = !this.isMobileProfileOpen;
    this.isMobileInsuranceOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (isPlatformBrowser(this.platformId) && event.target instanceof Element) {
      if (!event.target.closest('.nav-link.group') &&
          !event.target.closest('.language-dropdown-container') &&
          !event.target.closest('.profile-dropdown-container')) {
        this.isMenuOpen = false;
        this.isLanguageMenuOpen = false;
        this.isProfileMenuOpen = false;
      }
      if (!event.target.closest('.mobile-nav-link')) {
        this.isTabletMenuOpen = false;
      }
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(): void {
    if (isPlatformBrowser(this.platformId)) {
      if (this.isMobileMenuOpen) {
        this.closeMobileMenu();
      }
      this.isMenuOpen = false;
      this.isLanguageMenuOpen = false;
      this.isProfileMenuOpen = false;
    }
  }
  
}