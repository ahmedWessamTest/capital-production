import { LanguageService } from './../../../core/services/language.service';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HeadingComponent } from '../../../core/shared/heading/heading.component';
import { TranslatePipe } from '@ngx-translate/core';

interface InsuranceCard {
  id: string;
  title: string;
  titleAr: string;
  imageUrl: string;
  altText: string;
  linkTitle: string;
  linkAriaLabel: string;
  link: string;
}

@Component({
  selector: 'app-categories',
  imports: [RouterLink, HeadingComponent, TranslatePipe],
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesComponent {
  private readonly languageService = inject(LanguageService);

  readonly lang = toSignal(this.languageService.currentLanguage$, {
    initialValue: this.languageService.getCurrentLanguage() || 'en'
  });

  readonly cards = signal<InsuranceCard[]>([
    {
      id: 'motor-insurance',
      title: 'Motor Insurance',
      titleAr: 'تأمين السيارات',
      imageUrl: 'assets/categories/motor.PNG',
      altText: 'Motor Insurance category',
      linkTitle: 'Go to Motor Insurance',
      linkAriaLabel: 'Go to Motor Insurance category',
      link: '/motor-insurance'
    },
    {
      id: 'property-insurance',
      titleAr: 'تأمين العقارات',
      title: 'Property Insurance',
      imageUrl: 'assets/categories/propert.PNG',
      altText: 'Property Insurance category',
      linkTitle: 'Go to Property Insurance',
      linkAriaLabel: 'Go to Property Insurance category',
      link: '/building-insurance'
    },
    {
      id: 'medical-insurance',
      titleAr: 'التامين الصحي',
      title: 'Medical Insurance',
      imageUrl: 'assets/categories/medical.PNG',
      altText: 'Medical Insurance category',
      linkTitle: 'Go to Medical Insurance',
      linkAriaLabel: 'Go to Medical Insurance category',
      link: '/medical-insurance'
    },
    {
      id: 'job-insurance',
      titleAr: 'التامين الوظيفي',
      title: 'Professional Indemnity',
      imageUrl: './assets/categories/job.png',
      altText: ' Professional Indemnity Insurance category',
      linkTitle: 'Go to  Professional Indemnity ',
      linkAriaLabel: 'Go to  Professional Indemnity Insurance category',
      link: '/job-insurance'
    }
  ]);

  onCardClick(cardId: string): void {
    console.log(`Card clicked: ${cardId}. You would navigate to a specific route here.`);
  }
}
