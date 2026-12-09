import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, SlicePipe } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ArabicBlogsService, ArabicBlogsResponse } from '@core/services/blogs/arabic-blogs.service';
import { LanguageService } from '@core/services/language.service';
import { API_CONFIG } from '@core/conf/api.config';
import { TruncatePipe } from '@core/pipes/truncate.pipe';
import { animate, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-arabic-blogs',
  templateUrl: './arabic-blogs.component.html',
  styleUrls: ['./arabic-blogs.component.css'],
  imports: [CommonModule, RouterModule, TruncatePipe, SlicePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('skeletonAnimation', [
      transition(':enter', [
        style({ opacity: 0.7 }),
        animate('300ms ease-in', style({ opacity: 1 })),
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0 })),
      ]),
    ]),
    trigger('cardAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.95)' }),
        animate('500ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
      ]),
    ]),
  ],
})
export class ArabicBlogsComponent implements OnInit {
  private blogsService = inject(ArabicBlogsService);
  private languageService = inject(LanguageService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly blogsResponse = signal<ArabicBlogsResponse | null>(null);
  readonly currentPage = signal<number>(1);
  API_CONFIG = API_CONFIG.BASE_URL_IMAGE;
  readonly isLoading = signal(true);
  readonly currentLanguage = this.languageService.currentLanguage;
  readonly loadedImages = signal<Set<string>>(new Set());

  constructor() {
    effect(() => {
      const lang = this.currentLanguage();
      if (lang !== 'ar') {
        this.router.navigate([`${lang}/english-blogs`]);
      }
    });
  }

  ngOnInit(): void {
    if (this.currentLanguage() !== 'ar') {
      return;
    }
    this.loadBlogs(this.currentPage());
  }

  loadBlogs(page: number): void {
    this.isLoading.set(true);
    this.loadedImages.set(new Set());
    this.blogsService
      .getArabicBlogs(page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.blogsResponse.set(response);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Error fetching blogs:', error);
          this.isLoading.set(false);
        },
      });
  }

  changePage(url: string | null): void {
    if (url) {
      const page = new URL(url).searchParams.get('page');
      if (page) {
        const nextPage = +page;
        this.currentPage.set(nextPage);
        this.loadBlogs(nextPage);
      }
    }
  }

  isImageLoaded(imageUrl: string): boolean {
    return this.loadedImages().has(imageUrl);
  }

  onImageLoad(imageUrl: string): void {
    this.loadedImages.update((set) => {
      const next = new Set(set);
      next.add(imageUrl);
      return next;
    });
  }

  parseDate(dateStr: string | null): Date | null {
    if (!dateStr) return null;
    const [day, month, year] = dateStr.split('-').map(Number);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    return new Date(year, month - 1, day);
  }
}