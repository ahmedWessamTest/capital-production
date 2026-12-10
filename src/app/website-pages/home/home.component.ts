import { Component, OnInit, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HeroSectionComponent } from './hero-section/hero-section.component';
import { PartenersSectionComponent } from './parteners-section/parteners-section.component';
import { CategoriesComponent } from './categories/categories.component';
import { BillComponent } from './bill/bill.component';
import { TestimonialsSectionComponent } from './testimonials-section/testimonials-section.component';
import { ClientsComponent } from './clients/clients.component';
import { HomeFormComponent } from './home-form/home-form.component';
import { BlogsPageComponent } from '../blogs/blogs-page/blogs-page.component';
import { AboutComponent } from '../about/about/about.component';
import { API_CONFIG } from '@core/conf/api.config';
import { Counter, Slider, HomeDataResponse, Testimonial, UpdatedGenericDataService } from '@core/services/updated-general.service';

@Component({
  selector: 'app-home',
  imports: [
    HeroSectionComponent,
    PartenersSectionComponent,
    CategoriesComponent,
    BillComponent,
    TestimonialsSectionComponent,
    ClientsComponent,
    HomeFormComponent,
    BlogsPageComponent,
    AboutComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  private readonly genericDataService = inject(UpdatedGenericDataService);
  private readonly imageUrl = API_CONFIG.BASE_URL_IMAGE;

  private readonly homeData = toSignal<HomeDataResponse | null>(this.genericDataService.homeData$, { initialValue: null });
  private readonly slidersStream = toSignal<Slider[] | null>(this.genericDataService.sliders$, { initialValue: null });
  private readonly testimonialsStream = toSignal<Testimonial[] | null>(this.genericDataService.testimonials$, { initialValue: null });

  readonly partners = computed<{ en_name: string; ar_name: string; image: string; alt: string }[]>(() => {
    const data = this.homeData();
    if (!data?.partners) return [];
    return data.partners.map(partner => ({
      ar_name: partner.ar_partner_name,
      en_name: partner.en_partner_name,
      image: this.imageUrl + partner.partner_image,
      alt: `${partner.en_partner_name} Logo`
    }));
  });

  readonly clients = computed<{ name: string; image: string; alt: string }[]>(() => {
    const data = this.homeData();
    if (!data?.clients) return [];
    return data.clients.map(client => ({
      name: client.en_client_name,
      image: this.imageUrl + client.client_image,
      alt: `${client.en_client_name} Company Logo`
    }));
  });

  readonly sliders = computed<Slider[]>(() => this.slidersStream() ?? this.homeData()?.slider ?? []);
  readonly counters = computed<Counter[]>(() => this.homeData()?.counters ?? []);
  readonly testimonials = computed<Testimonial[]>(() => this.testimonialsStream() ?? this.homeData()?.testimonials ?? []);
  readonly isDataLoaded = computed<boolean>(() => this.homeData() !== null);

  ngOnInit(): void {
    // Initiate data fetching immediately
    this.genericDataService.fetchAllData();
  }
}
