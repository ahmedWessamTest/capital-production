
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DatePipe } from '@angular/common';
import { CarouselComponent, CarouselModule, OwlOptions, SlidesOutputData } from 'ngx-owl-carousel-o';
import { Observable } from 'rxjs';
import { LanguageService } from '../../../core/services/language.service';
import { HeadingComponent } from '@core/shared/heading/heading.component';
import { ArabicBlogsService, ArabicBlog, ArabicBlogsResponse } from '@core/services/blogs/arabic-blogs.service';
import { EnglishBlogsService, EnglishBlog, EnglishBlogsResponse } from '@core/services/blogs/english-blogs.service';
import { API_CONFIG } from '@core/conf/api.config';
import { TranslatePipe } from '@ngx-translate/core';
import { trigger, transition, style, animate } from '@angular/animations';
import { Router, RouterLink } from '@angular/router';

interface BlogItem {
  id: string;
  title: string;
  date: Date | null;
  imageSrc: string;
  imageAlt: string;
  en_slug?: string;
  ar_slug?: string;
}

@Component({
  selector: 'app-blog-slider',
  animations: [
    trigger('skeletonAnimation', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-in', style({ opacity: 1 })),
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0 })),
      ]),
    ]),
  ],
  imports: [CommonModule, CarouselModule, HeadingComponent, TranslatePipe, RouterLink, DatePipe],
  templateUrl: './blogs-page.component.html',
  styleUrls: ['./blogs-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogsPageComponent {
  private languageService = inject(LanguageService);
  private arabicBlogsService = inject(ArabicBlogsService);
  private englishBlogsService = inject(EnglishBlogsService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly owlCarousel = viewChild<CarouselComponent>('owlCarousel');

  readonly blogItems = signal<BlogItem[]>([]);
  readonly currentLanguage = this.languageService.currentLanguage;
  readonly isLoading = signal(true);
  readonly isLanguageChanging = signal(false);
  readonly centeredSlideId = signal<string | null>(null);

  private readonly baseOptions: OwlOptions = {
    loop: true,
    mouseDrag: false,
    touchDrag: false,
    pullDrag: false,
    dots: false,
    navSpeed: 700,
    smartSpeed: 700,
    navText: ['<', '>'],
    nav: true,
    center: true,
    autoplay: false,
    margin: 16,
    responsive: {
      0: { items: 1, nav: true },
      400: { items: 1, nav: true },
      600: { items: 2, nav: true },
      1000: { items: 3, nav: true },
    },
  };

  readonly customOptions = computed<OwlOptions>(() => ({
    ...this.baseOptions,
    rtl: this.currentLanguage() === 'ar',
  }));

  constructor() {
    effect(() => {
      const lang = this.currentLanguage();
      this.isLanguageChanging.set(true);
      this.fetchBlogs(lang);
      const carousel = this.owlCarousel();
      const items = this.blogItems();
      if (carousel && items.length > 0) {
        carousel.to(items[0].id);
      }
    });
  }

  private fetchBlogs(lang: string): void {
    this.isLoading.set(true);
    const observable: Observable<ArabicBlogsResponse | EnglishBlogsResponse> =
      lang === 'ar'
        ? this.arabicBlogsService.getArabicBlogs()
        : this.englishBlogsService.getEnglishBlogs();

    observable.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        const blogs = response.rows.data.slice(0, 6);
        const items: BlogItem[] = blogs.map((blog) =>
          this.transformBlog(blog as ArabicBlog | EnglishBlog, lang)
        );
        this.blogItems.set(items);
        this.isLoading.set(false);
        this.isLanguageChanging.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.isLanguageChanging.set(false);
      },
    });
  }

  private transformBlog(blog: ArabicBlog | EnglishBlog, lang: string): BlogItem {
    const isArabic = lang === 'ar';
    const dateStr = (blog as ArabicBlog).blog_date || (blog as EnglishBlog).blog_date;

    let date: Date | null = null;
    if (dateStr) {
      const [day, month, year] = dateStr.split('-').map(Number);
      date = new Date(year, month - 1, day);
      if (isNaN(date.getTime())) {
        date = null;
      }
    }

    return {
      id: `blog-${blog.id}`,
      title: isArabic ? (blog as ArabicBlog).ar_blog_title : (blog as EnglishBlog).en_blog_title,
      date: date || null,
      imageSrc: API_CONFIG.BASE_URL_IMAGE + blog.main_image,
      imageAlt: `Blog post titled ${isArabic ? (blog as ArabicBlog).ar_blog_title : (blog as EnglishBlog).en_blog_title}`,
      en_slug: (blog as EnglishBlog).en_slug,
      ar_slug: (blog as ArabicBlog).ar_slug,
    };
  }

  navigateToBlog(item: BlogItem): void {
    const lang = this.currentLanguage();
    this.router.navigate([lang, 'blog', lang === 'en' ? item.en_slug : item.ar_slug]);
  }

  onTranslated(data: SlidesOutputData): void {
    const centeredSlide = data.slides?.find((slide) => slide.center);
    this.centeredSlideId.set(centeredSlide ? centeredSlide.id : null);
  }

  getShortMonth(date: string | Date | null): string {
    if (!date) return '';
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const d = new Date(date);
    return months[d.getMonth()];
  }
}