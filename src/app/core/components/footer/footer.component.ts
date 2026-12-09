import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { LanguageService } from '@core/services/language.service';
import { TranslatePipe } from '@ngx-translate/core';
import { UpdatedGenericDataService } from '@core/services/updated-general.service';
import { PhoneFormatPipe } from '@core/pipes/phone-format.pipe';

@Component({
  selector: 'app-footer',
  imports: [RouterModule, CommonModule, TranslatePipe, PhoneFormatPipe],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  private languageService = inject(LanguageService);
  private genericDataService = inject(UpdatedGenericDataService);

  readonly lang = this.languageService.currentLanguage;
  readonly aboutDownload = this.genericDataService.aboutDownload;
  readonly isLoading = computed(
    () => !this.genericDataService.contactData()?.contact && !this.aboutDownload()
  );

  readonly footerData = computed(() => {
    const contact = this.genericDataService.contactData()?.contact;
    const currentLang = this.lang();

    return {
      title: '',
      description: '',
      companyInfo: '',
      downloadapp: '',
      contact: {
        email: contact?.email || '',
        en_address: contact?.en_address || '',
        ar_address: contact?.ar_address || '',
        phone1: contact?.first_phone || '',
        phone2: contact?.second_phone || '',
        phone3: contact?.third_phone || '',
        phone4: contact?.fourth_phone || '',
        whatsapp: contact?.whatsapp || '',
      },
      navigation: [
        { en_name: 'Home Page ', ar_name: 'الرئيسية', path: 'home' },
        { en_name: 'About Us', ar_name: 'معلومات عنا', path: 'about' },
        { en_name: 'Claims', ar_name: 'المطالبات', path: 'claims-info' },
        {
          en_name: 'Blogs',
          ar_name: 'المدونات',
          path: currentLang === 'en' ? 'english-blogs' : 'arabic-blogs',
        },
        { en_name: 'Get in touch', ar_name: 'اتصل بنا', path: 'contact' },
      ],
      socialLinks: contact
        ? [
            { name: 'Facebook', url: contact.facebook, icon: '/assets/footer/facebook.svg' },
            { name: 'Instagram', url: contact.instagram, icon: '/assets/footer/insta.svg' },
            { name: 'Twitter', url: contact.twitter, icon: '/assets/footer/x.svg' },
            { name: 'LinkedIn', url: contact.linkedin, icon: '/assets/footer/lin.svg' },
          ]
        : [
            { name: 'Facebook', url: '#', icon: '/assets/footer/facebook.svg' },
            { name: 'Instagram', url: '#', icon: '/assets/footer/insta.svg' },
            { name: 'Twitter', url: '#', icon: '/assets/footer/x.svg' },
            { name: 'LinkedIn', url: '#', icon: '/assets/footer/lin.svg' },
          ],
      copyright: {
        year: new Date().getFullYear(),
        company: '',
      },
    };
  });
}