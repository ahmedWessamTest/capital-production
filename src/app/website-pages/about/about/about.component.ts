import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { UpdatedGenericDataService } from '@core/services/updated-general.service';
import { LanguageService } from '@core/services/language.service';
import { API_CONFIG } from '@core/conf/api.config';
import { HeadingComponent } from "@core/shared/heading/heading.component";
import { TranslatePipe } from '@ngx-translate/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.css'],
  imports: [CommonModule, HeadingComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutComponent implements OnInit {
  private genericDataService = inject(UpdatedGenericDataService);
  private languageService = inject(LanguageService);
  private meta = inject(Meta);
  private title = inject(Title);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly isHome = input<boolean>(false);
  readonly aboutData = this.genericDataService.aboutData;
  readonly lang = this.languageService.currentLanguage;
  readonly isArabic = this.languageService.isRtl;
  baseImageUrl: string = API_CONFIG.BASE_URL_IMAGE;

  constructor() {
    effect(() => {
      const data = this.aboutData();
      const arabic = this.isArabic();
      if (data && !this.isHome() && this.router.url.includes('/about')) {
        const metaTitle = arabic ? data.about.ar_meta_title : data.about.en_meta_title;
        const metaDescription = arabic ? data.about.ar_meta_description : data.about.en_meta_description;
        this.title.setTitle(metaTitle);
        this.meta.updateTag({ name: 'description', content: metaDescription });
      }
    });
  }

  ngOnInit(): void {
    this.genericDataService
      .getAboutData()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (err) => console.error('Error in about data subscription:', err),
      });
  }

  onImageLoad(event: Event): void {
    const imgElement = event.target as HTMLImageElement;
    const parent = imgElement.parentElement;
    if (parent) {
      const skeleton = parent.querySelector('.image-skeleton');
      if (skeleton) {
        skeleton.classList.add('hidden');
      }
    }
  }
}