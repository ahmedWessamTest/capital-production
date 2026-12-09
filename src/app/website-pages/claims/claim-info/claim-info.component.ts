import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { LanguageService } from '@core/services/language.service';
import {
  ClaimInfo,
  Feature,
  UpdatedGenericDataService,
} from '@core/services/updated-general.service';
import { TranslatePipe } from '@ngx-translate/core';
import { HomeFormComponent } from '../../home/home-form/home-form.component';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-claim-info',
  imports: [TranslatePipe, HomeFormComponent, RouterLink],
  templateUrl: './claim-info.component.html',
  styleUrl: './claim-info.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClaimInfoComponent implements OnInit {
  private generalService = inject(UpdatedGenericDataService);
  private titleService = inject(Title);
  private metaService = inject(Meta);
  private languageService = inject(LanguageService);
  private destroyRef = inject(DestroyRef);

  readonly claimInfo = signal<ClaimInfo | null>(null);
  readonly features = signal<Feature[]>([]);
  readonly currentLang = this.languageService.currentLanguage;

  readonly mainTitle = computed(() => {
    const info = this.claimInfo();
    return this.currentLang() === 'ar'
      ? info?.ar_main_title ?? ''
      : info?.en_main_title ?? '';
  });

  readonly mainText = computed(() => {
    const info = this.claimInfo();
    return this.currentLang() === 'ar'
      ? info?.ar_main_text ?? ''
      : info?.en_main_text ?? '';
  });

  constructor() {
    effect(() => {
      const info = this.claimInfo();
      const lang = this.currentLang();
      if (!info) return;

      const metaTitle = lang === 'ar' ? info.ar_meta_title : info.en_meta_title;
      const metaText = lang === 'ar' ? info.ar_meta_text : info.en_meta_text;
      this.titleService.setTitle(metaTitle);
      this.metaService.updateTag({ name: 'description', content: metaText });
    });
  }

  ngOnInit(): void {
    this.generalService
      .getClaimInfoOnce(1)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        this.claimInfo.set(data);
      });

    this.generalService
      .getFeatures()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        this.features.set(data);
      });
  }
}
