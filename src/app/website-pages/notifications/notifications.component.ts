import {
  animate,
  state,
  style,
  transition,
  trigger,
} from '@angular/animations';
import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@core/services/auth/auth.service';
import { LanguageService } from '@core/services/language.service';
import { ClaimNotify, GeneralNotify, NotificationsResponse, NotificationsService, PolicyNotify } from '@core/services/notifications/notifications.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';
type NotificationsType = 'general' | 'policies' | 'claims'; 
@Component({
  selector: 'app-notifications',
  imports: [RouterModule, TranslatePipe],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
  animations: [
    trigger('fadeInOut', [
      state('loading', style({ opacity: 0.7 })),
      state('loaded', style({ opacity: 1 })),
      transition('loading => loaded', [animate('0.5s ease-in')]),
      transition('loaded => loading', [animate('0.3s ease-out')]),
    ]),
  ]})
export class NotificationsComponent implements OnInit,OnDestroy{
  private destroy$ = new Subject<void>()
 readonly activeTab  = signal<NotificationsType>("general");
 
  readonly allNotifications = signal<NotificationsResponse>({
    generalNotify: [],
      policyNotify: [],
      claimNotify: []
  }) ;
  readonly isLoading = signal<boolean>(true);
  readonly currentTabNotification = computed<GeneralNotify[] | PolicyNotify[] | ClaimNotify[]>(()=>{
  switch(this.activeTab()) {
    case 'policies': return this.allNotifications().policyNotify;
    case 'claims' : return this.allNotifications().claimNotify;
    default: return this.allNotifications().generalNotify;
  }
 })
  private notificationService = inject(NotificationsService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private _languageService = inject(LanguageService);
  public translate = inject(TranslateService);
  lang = this._languageService.currentLanguage;
  currentLang$ = this._languageService.currentLanguage$;
  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      if (!this.authService.isAuthenticated()) {
        this.router.navigate(['/', this._languageService.getCurrentLanguage()]);
        return;
      }
      this.fetchNotifications();
    }
  }

  fetchNotifications() {
    this.isLoading.set(true) ;
    this.notificationService.getNotifications().pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        console.log("Notifications:",data);
        this.allNotifications.set(data);
        this.isLoading.set(false) ;
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  formatInputDate(date: string | null): Date | null {
    if (!date) return null;

    // Try parsing as ISO date first
    let parsedDate = new Date(date);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate;
    }

    // Fallback to existing logic for YYYY-MM-DD or DD-MM-YYYY
    const dateParts = date.split(/[-/]/);
    let year: number, month: number, day: number;
    if (dateParts[0].length === 4) {
      [year, month, day] = dateParts.map(Number);
    } else if (dateParts[2].length === 4) {
      [day, month, year] = dateParts.map(Number);
    } else {
      return null;
    }
    if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
    parsedDate = new Date(year, month - 1, day);
    return isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  formatDisplayDate(date: string | null): string {
    const parsedDate = this.formatInputDate(date);
    if (!parsedDate) return 'N/A';
    const formattedDay = parsedDate.getDate().toString().padStart(2, '0');
    const formattedMonth = parsedDate.toLocaleString(`${this.lang() === "ar"?'ar-EG' : 'en-US'}`, {
      month: 'long',
    });
    const formattedYear = parsedDate.getFullYear();
    return `${formattedDay}, ${formattedMonth} ${formattedYear}`;
  }
  ngOnDestroy(): void {
      this.destroy$.next();
      this.destroy$.complete();
  }
  notificationRedirect(notification: GeneralNotify | PolicyNotify | ClaimNotify):void {
    const data = this.activeTab() === 'policies' ? (notification as PolicyNotify).policy : (notification as ClaimNotify).claim;
    const title = notification?.notification_title ?? '';
    if(this.activeTab() === 'policies') {
      if(title.includes('New Comment!')) {
this.router.navigate(['/',this.lang(),'policies',data.id,notification.request_type,'comments'])
      }else {
        this.router.navigate(['/',this.lang(),'policies',data.id,notification.request_type])
      }
    } else {
      // /en/claims/38/medical/comments
      this.router.navigate(['/',this.lang(),'claims',data.id,notification.request_type,'comments'])
    }
  }
  getNotificationLabel(notification: GeneralNotify | PolicyNotify | ClaimNotify):string {
    const isAr = this.lang() === 'ar';
    const title = notification?.notification_title ?? '';
    if (title.includes('New Comment!')) {
    return isAr ? 'اذهب الي التعليقات' : 'Go to comments';
  }
  if (title.includes('Update Alert!')) {
    if (this.activeTab() === 'policies') {
      return isAr ? 'اذهب الي الوثيقه' : 'Go to policy';
    }
    if (this.activeTab() === 'claims') {
      return isAr ? 'اذهب الي المطالبه' : 'Go to claim';
    }
  }
  return ""
  }
  getStatus(notification: GeneralNotify | PolicyNotify | ClaimNotify):string {
    if(this.activeTab() === "policies") {
      return (notification as PolicyNotify).policy.active_status;
    } else if (this.activeTab() === "claims") {
      return (notification as ClaimNotify).claim.status; 
    }
    return ''
  }
  getArabicStatus(notificationText:string):string {
    if(notificationText === "pending") {
      return "قيد الانتظار"
    } else if (notificationText === "confirmed") {
      return "تم الطلب"
    }else if (notificationText === "canceled") {
return "تم الإلغاء"
    }
    return notificationText
  }
  getClaimNotificationNumber(notification:GeneralNotify | PolicyNotify | ClaimNotify):string {
      return(notification as ClaimNotify).claim.claim_number
  }
  getNotificationSubTitle(notification: GeneralNotify | PolicyNotify | ClaimNotify): string {
  const lang = this.lang();
  const isUpdate = notification?.notification_title?.includes('Update');
  let map: Record<string, { update: string[]; comment: string[] }>;
  if(this.activeTab() === "policies"){
    map = {
      medical: {
        update: ["وثيقة التأمين الطبي", "New Medical Insurance Policy"],
        comment: ["تعليق من وثيقة التأمين الطبي", "New Medical Insurance Policy Comment"]
      },
      job: {
        update: ["وثيقة التأمين المهني", "New Professional Indemnity Policy"],
        comment: ["تعليق من وثيقة التأمين المهني", "New Professional Indemnity Policy Comment"]
      },
      motor: {
        update: ["وثيقة تأمين السيارات", "New Motor Insurance Policy"],
        comment: ["تعليق من وثيقة تأمين السيارات", "New Motor Insurance Policy Comment"]
      },
      building: {
        update: ["وثيقة تأمين الممتلكات", "New Property Insurance Policy"],
        comment: ["تعليق من وثيقة تأمين الممتلكات", "New Property Insurance Policy Comment"]
      }
    };
  } else {
    map = {
      medical: {
        update: ["مطالبه التأمين الطبي", "New Medical Insurance Claim "],
        comment: ["تعليق من مطالبه التأمين الطبي", "New Medical Insurance Claim  Comment"]
      },
      job: {
        update: ["مطالبه التأمين المهني", "New Professional Indemnity Claim "],
        comment: ["تعليق من مطالبه التأمين المهني", "New Professional Indemnity Claim  Comment"]
      },
      motor: {
        update: ["مطالبه تأمين السيارات", "New Motor Insurance Claim "],
        comment: ["تعليق من مطالبه تأمين السيارات", "New Motor Insurance Claim  Comment"]
      },
      building: {
        update: ["مطالبه تأمين الممتلكات", "New Property Insurance Claim "],
        comment: ["تعليق من مطالبه تأمين الممتلكات", "New Property Insurance Claim  Comment"]
      }
    };
  }

  const data = notification.request_type ? map[notification.request_type] : undefined;
  if (!data) return '';
  const mode = isUpdate ? data.update : data.comment;
  return lang === 'ar' ? mode[0] : mode[1];
}

}
