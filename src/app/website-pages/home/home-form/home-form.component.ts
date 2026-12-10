import {
  DOCUMENT,
  isPlatformBrowser,
} from '@angular/common';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { CustomTranslatePipe } from '@core/pipes/translate.pipe';
import { LanguageService } from '@core/services/language.service';
import {
  BuildingInsurance,
  BuildingInsuranceService,
  BuildType,
  Country,
} from '@core/services/policies/building-policy.service';
import { JopPolicyService } from '@core/services/policies/jop-policy.service';
import {
  MedicalInsurance,
  MedicalInsuranceService,
} from '@core/services/policies/medical-policy.service';
import {
  CarBrand,
  CarModel,
  CarType,
  MotorInsurance,
  MotorInsuranceService,
} from '@core/services/policies/motors-policy.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { validateUploadFile, uploadErrorKey } from '@core/utils/file-validation';
import { HeadingComponent } from '@core/shared/heading/heading.component';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { API_CONFIG } from '../../../core/conf/api.config';
import { AuthStorageService } from '../../../core/services/auth/auth-storage.service';
import { AuthService } from '../../../core/services/auth/auth.service';
import { CustomeDropMenuComponent } from '../../../core/shared/custome-drop-menu/custome-drop-menu.component';
import { formDataToObject } from '@core/utils/form-utils';

interface InsuranceType {
  id: string;
  name: string;
  en_name: string;
  ar_name: string;
  active: boolean;
}

interface DropdownOption {
  title: string;
  code: string;
  agreed: boolean;
  disabled?: boolean;
}

interface UserPolicy {
  id: number;
  user_id: number;
  category_id: number;
  [key: string]: unknown;
}

interface UserPoliciesResponse {
  user: Record<string, unknown>;
  medical: UserPolicy[];
  motor: UserPolicy[];
  building: UserPolicy[];
  jop: UserPolicy[];
}

interface FieldConfig {
  type: string;
  placeholder: string;
  options?: { value: string | number; label: string }[];
}

@Component({
  selector: 'app-home-form',
  imports: [
    ReactiveFormsModule,
    CustomeDropMenuComponent,
    TranslatePipe,
    CustomTranslatePipe,
    HeadingComponent,
  ],
  templateUrl: './home-form.component.html',
  styleUrls: ['./home-form.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeFormComponent implements OnInit {
  private readonly document = inject(DOCUMENT);
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly authStorage = inject(AuthStorageService);
  private readonly authService = inject(AuthService);
  private readonly motorInsuranceService = inject(MotorInsuranceService);
  private readonly medicalInsuranceService = inject(MedicalInsuranceService);
  private readonly buildingInsuranceService = inject(BuildingInsuranceService);
  private readonly jopPolicyService = inject(JopPolicyService);
  private readonly router = inject(Router);
  readonly translate = inject(TranslateService);
  private readonly alertService = inject(AlertService);
  private readonly languageService = inject(LanguageService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly isClaim = input<boolean>(true);

  readonly userDataStatus = signal<Record<string, boolean>>({
    fullName: false,
    email: false,
    phoneNumber: false,
  });
  claimForm!: FormGroup;
  readonly currentStep = signal<number>(1);
  readonly isManualPolicy = signal<boolean>(false);
  readonly dropdownOptions = signal<DropdownOption[]>([]);
  readonly isLoadingPolicies = signal<boolean>(false);
  readonly userPolicies = signal<UserPoliciesResponse | null>(null);
  readonly isLoadingNext = signal<boolean>(false);
  readonly isLoadingSubmit = signal<boolean>(false);
  readonly controlNames = signal<string[]>(['fullName', 'email', 'phoneNumber']);

  private readonly baseUrl = API_CONFIG.BASE_URL;
  readonly insuranceTypes = signal<InsuranceType[]>([
    {
      id: 'car',
      name: 'Car ',
      en_name: 'Car ',
      ar_name: 'تأمين السيارة',
      active: true,
    },
    {
      id: 'medical',
      name: 'Medical ',
      en_name: 'Medical ',
      ar_name: 'التأمين الطبي',
      active: false,
    },
    {
      id: 'property',
      name: 'Property ',
      en_name: 'Property ',
      ar_name: 'تأمين العقارات',
      active: false,
    },
    {
      id: 'jop',
      name: 'Professional ',
      en_name: 'Professional ',
      ar_name: 'تأمين الوظائف',
      active: false,
    },
  ]);

  readonly carTypes = signal<CarType[]>([]);
  readonly carBrands = signal<CarBrand[]>([]);
  readonly carModels = signal<CarModel[]>([]);
  readonly showCustomCarModelsId = signal<boolean>(false);
  readonly carYears = signal<number[]>([]);
  readonly showCustomCarBrandId = signal<boolean>(false);
  readonly motorInsurances = signal<MotorInsurance[]>([]);
  readonly medicalInsurances = signal<MedicalInsurance[]>([]);
  readonly buildingTypes = signal<BuildType[]>([]);
  readonly buildingCountries = signal<Country[]>([]);
  readonly filteredBuildingCountries = signal<Country[]>([]);
  readonly buildingInsurances = signal<BuildingInsurance[]>([]);

  readonly showCustomJobTitle = signal<boolean>(false);
  readonly selectedMainIdFile = signal<File | null>(null);
  readonly selectedSecondIdFile = signal<File | null>(null);
  readonly jobTitleOptions = [
    {
      en: 'Lawyers and legal consultants',
      ar: 'المحامون والمستشارون القانونيون',
    },
    { en: 'Accountants and auditors', ar: 'المحاسبون والمراجعون' },
    { en: 'Insurance brokers and agents', ar: 'وسطاء ووكلاء التأمين' },
    {
      en: 'Doctors, dentists, and other medical professionals',
      ar: 'الأطباء وأطباء الأسنان وغيرهم من المتخصصين في المجال الطبي',
    },
    { en: 'Engineers and architects', ar: 'المهندسون والمعماريون' },
    {
      en: 'IT consultants and software developers',
      ar: 'مستشارو تكنولوجيا المعلومات ومطورو البرمجيات',
    },
    {
      en: 'Management and business consultants',
      ar: 'مستشارو الإدارة والأعمال',
    },
    { en: 'Surveyors and valuers', ar: 'المسّاحون والمثمنون' },
    {
      en: 'Media, marketing, and creative agencies providing professional services',
      ar: 'وكالات الإعلام والتسويق والإبداع التي تقدم خدمات مهنية',
    },
    { en: 'Others', ar: 'آخرون' },
  ];

  readonly formFieldsConfig = signal<Record<string, FieldConfig>>({
    fullName: { type: 'text', placeholder: 'pages.home_form.fields.fullName' },
    email: { type: 'email', placeholder: 'pages.home_form.fields.email' },
    phoneNumber: {
      type: 'tel',
      placeholder: 'pages.home_form.fields.phoneNumber',
    },
    selectedPolicy: {
      type: 'dropdown',
      placeholder: 'pages.home_form.fields.selectedPolicy',
    },
    message: {
      type: 'textarea',
      placeholder: 'pages.home_form.fields.message',
    },
    birthdate: {
      type: 'date',
      placeholder: 'pages.home_form.fields.birthdate',
    },
    gender: {
      type: 'select',
      placeholder: 'pages.home_form.fields.gender',
      options: [
        { value: 'male', label: 'pages.home_form.options.male' },
        { value: 'female', label: 'pages.home_form.options.female' },
      ],
    },
    insurancePolicyNumber: {
      type: 'text',
      placeholder: 'pages.home_form.fields.insurancePolicyNumber',
    },
    notes: { type: 'textarea', placeholder: 'pages.home_form.fields.notes' },
    car_type_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.car_type_id',
    },
    car_brand_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.car_brand_id',
    },
    custom_car_brand_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.custom_car_brand_id',
    },
    car_model_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.car_model_id',
    },
    custom_car_model_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.custom_car_model_id',
    },
    car_year: {
      type: 'select',
      placeholder: 'pages.home_form.fields.car_year',
    },
    car_price: {
      type: 'number',
      placeholder: 'pages.home_form.fields.car_price',
    },
    motor_insurance_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.motor_insurance_id',
    },
    medical_insurance_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.medical_insurance_id',
    },
    building_type_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.building_type_id',
    },
    building_country_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.building_country_id',
    },
    building_price: {
      type: 'number',
      placeholder: 'pages.home_form.fields.building_price',
    },
    building_insurance_id: {
      type: 'select',
      placeholder: 'pages.home_form.fields.building_insurance_id',
    },
    jop_title: {
      type: 'select',
      placeholder: 'pages.home_form.fields.jop_title',
    },
    custom_jop_title: {
      type: 'text',
      placeholder: 'pages.home_form.fields.custom_jop_title',
    },
    jop_price: {
      type: 'number',
      placeholder: 'pages.home_form.fields.jop_price',
    },
    jop_main_id: {
      type: 'file',
      placeholder: 'pages.home_form.fields.jop_main_id',
    },
    jop_second_id: {
      type: 'file',
      placeholder: 'pages.home_form.fields.jop_second_id',
    },
  });

  private readonly categoryIds: Record<string, number> = {
    medical: 1,
    car: 2,
    property: 3,
    jop: 5,
  };

  constructor() {
    this.claimForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: [
        '',
        [Validators.required, Validators.pattern(/^01[0125]\d{8}$/)],
      ],
    });

    this.languageService.currentLanguage$
      .pipe(takeUntilDestroyed())
      .subscribe((lang) => {
        this.updateDirection(lang);
      });
  }

  ngOnInit(): void {
    const initialActiveType = this.insuranceTypes().find((type) => type.active);
    if (!initialActiveType) {
      this.insuranceTypes.update((types) =>
        types.map((t, index) => ({ ...t, active: index === 0 }))
      );
    }
    this.currentStep.set(1);
    this.prefillUserData();
  }

  private setFieldOptions(
    fieldName: string,
    options: { value: string | number; label: string }[]
  ): void {
    this.formFieldsConfig.update((config) => ({
      ...config,
      [fieldName]: {
        ...config[fieldName],
        options,
      },
    }));
  }

  private updateDirection(lang: string): void {
    if (isPlatformBrowser(this.platformId)) {
      this.document.documentElement.setAttribute(
        'dir',
        lang === 'ar' ? 'rtl' : 'ltr'
      );
    }
  }

  private fetchUserPolicies(): Observable<UserPoliciesResponse | null> {
    const userId = this.authStorage.getUserData()?.id;
    if (userId) {
      this.isLoadingPolicies.set(true);
      const params = new HttpParams().set('type', 'all');
      return this.http
        .get<UserPoliciesResponse>(
          `${this.baseUrl}app-profile/userpolicy/${userId}`,
          { params }
        )
        .pipe(
          tap((response) => {
            this.userPolicies.set(response);
            this.fetchPolicyOptions();
            this.isLoadingPolicies.set(false);
          }),
          catchError((error) => {
            console.error('Error fetching user policies:', error);
            this.isLoadingPolicies.set(false);
            return of(null);
          })
        );
    }
    return of(null);
  }

  private prefillUserData(): void {
    if (typeof window !== 'undefined' && this.authService.isAuthenticated()) {
      const userData = this.authStorage.getUserData() as { name?: string; email?: string; phone?: string } | null;

      if (userData) {
        const { name: fullName, email, phone: phoneNumber } = userData;

        this.claimForm.patchValue({ fullName, email, phoneNumber });

        this.userDataStatus.set({
          fullName: !!userData.name,
          email: !!userData.email,
          phoneNumber: !!userData.phone,
        });

        this.claimForm.markAllAsTouched();
      }
    }
  }

  selectInsuranceType(selectedType: InsuranceType): void {
    this.insuranceTypes.update((types) =>
      types.map((type) => ({ ...type, active: type.id === selectedType.id }))
    );
    this.isManualPolicy.set(false);
    this.resetDropdownSelection();
    this.updateFormFields();
    this.fetchPolicyOptions();
  }

  private resetDropdownSelection(): void {
    this.dropdownOptions.set([]);
    this.claimForm.get('selectedPolicy')?.patchValue('');
  }

  private fetchPolicyOptions(): void {
    this.isLoadingPolicies.set(true);
    this.dropdownOptions.set([]);

    const activeType =
      this.insuranceTypes().find((type) => type.active)?.id || 'medical';
    const policiesData = this.userPolicies();
    if (policiesData) {
      let policies: UserPolicy[];
      switch (activeType) {
        case 'medical':
          policies = policiesData.medical;
          this.dropdownOptions.set(
            policies.map((policy) => ({
              title: String(policy['name'] ?? ''),
              code: String(policy['medical_insurance_number'] ?? ''),
              agreed: policy['active_status'] === 'confirmed',
              disabled: policy['active_status'] !== 'confirmed',
            }))
          );
          break;
        case 'car':
          policies = policiesData.motor;
          this.dropdownOptions.set(
            policies.map((policy) => ({
              title: String(policy['name'] ?? ''),
              code: String(policy['motor_insurance_number'] ?? ''),
              agreed: policy['active_status'] === 'active',
              disabled: policy['active_status'] !== 'confirmed',
            }))
          );
          break;
        case 'property':
          policies = policiesData.building;
          this.dropdownOptions.set(
            policies.map((policy) => ({
              title: String(policy['name'] ?? ''),
              code: String(policy['building_insurance_number'] ?? ''),
              agreed: policy['active_status'] === 'active',
              disabled: policy['active_status'] !== 'confirmed',
            }))
          );
          break;
        case 'jop':
          policies = policiesData.jop;
          this.dropdownOptions.set(
            policies.map((policy) => ({
              title: String(policy['name'] ?? ''),
              code: String(policy['jop_insurance_number'] ?? ''),
              agreed: policy['active_status'] === 'confirmed',
              disabled: policy['active_status'] !== 'confirmed',
            }))
          );
          break;
      }
    }
    this.isLoadingPolicies.set(false);
  }

  buildCarBrandOptions(): void {
    this.setFieldOptions(
      'car_brand_id',
      this.carBrands().map((brand) => ({
        value: brand.id,
        label: this.translate.currentLang() === 'en' ? brand.en_title : brand.ar_title,
      }))
    );
  }

  updateFormFields(): void {
    const activeType = this.insuranceTypes().find((type) => type.active)?.id;
    const currentValues = this.claimForm.value;

    const setControl = (name: string, value: unknown, validators: import('@angular/forms').ValidatorFn[]) => {
      if (this.claimForm.get(name)) {
        this.claimForm.get(name)?.patchValue(value);
        this.claimForm.get(name)?.setValidators(validators);
      } else {
        this.claimForm.addControl(name, this.fb.control(value, validators));
      }
      this.claimForm.get(name)?.updateValueAndValidity();
    };

    const removeControls = (fieldNames: string[]) => {
      fieldNames.forEach((fieldName) => {
        if (this.claimForm.contains(fieldName)) {
          this.claimForm.removeControl(fieldName);
        }
      });
    };

    const allPossibleDynamicFields = [
      'selectedPolicy',
      'message',
      'birthdate',
      'gender',
      'insurancePolicyNumber',
      'notes',
      'status',
      'category_id',
      'user_id',
      'medical_insurance_id',
      'motor_insurance_id',
      'building_insurance_id',
      'car_type_id',
      'car_brand_id',
      'custom_car_brand_id',
      'car_model_id',
      'custom_car_model_id',
      'car_year',
      'car_price',
      'building_type_id',
      'building_country_id',
      'building_price',
      'jop_title',
      'custom_jop_title',
      'jop_price',
      'jop_main_id',
      'jop_second_id',
    ];

    removeControls(allPossibleDynamicFields);

    if (this.currentStep() === 1) {
      setControl('fullName', currentValues.fullName || '', [
        Validators.required,
        Validators.minLength(2),
      ]);
      setControl('email', currentValues.email || '', [
        Validators.required,
        Validators.email,
      ]);
      setControl('phoneNumber', currentValues.phoneNumber || '', [
        Validators.required,
        Validators.pattern(/^01[0125]\d{8}$/),
      ]);
    } else if (this.currentStep() === 2) {
      setControl('fullName', currentValues.fullName || '', [
        Validators.required,
        Validators.minLength(2),
      ]);
      setControl('email', currentValues.email || '', [
        Validators.required,
        Validators.email,
      ]);
      setControl('phoneNumber', currentValues.phoneNumber || '', [
        Validators.required,
        Validators.pattern(/^01[0125]\d{8}$/),
      ]);

      if (this.isManualPolicy()) {
        setControl(
          'insurancePolicyNumber',
          currentValues.insurancePolicyNumber || '',
          [Validators.required, Validators.minLength(4)]
        );
        setControl('notes', currentValues.notes || '', [
          Validators.required,
          Validators.minLength(10),
        ]);
        setControl('status', 'REQUESTED', [Validators.required]);
        setControl('user_id', this.authStorage.getUserData()?.id || '', [
          Validators.required,
        ]);
        setControl('category_id', this.categoryIds[activeType!], [
          Validators.required,
        ]);

        switch (activeType) {
          case 'medical':
            setControl(
              'birthdate',
              this.formatDateToYMD(currentValues.birthdate) || '',
              [Validators.required, Validators.pattern(/^\d{4}-\d{2}-\d{2}$/)]
            );
            setControl('gender', currentValues.gender || '', [
              Validators.required,
            ]);

            this.medicalInsuranceService
              .fetchMedicalData()
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: (data) => {
                  const active = data.category.medicalinsurances.filter(
                    (ins) => ins.active_status === '1'
                  );
                  this.medicalInsurances.set(active);
                  this.setFieldOptions(
                    'medical_insurance_id',
                    active.map((ins) => ({
                      value: ins.id,
                      label: `${ins.en_title} (${ins.company_name} (${ins.month_money} / ${ins.year_money}))`,
                    }))
                  );
                },
                error: (err) =>
                  console.error('Error fetching medical data:', err),
              });
            break;

          case 'car':
            setControl('car_type_id', currentValues.car_type_id || '', [
              Validators.required,
            ]);
            setControl('car_brand_id', currentValues.car_brand_id || '', [
              Validators.required,
            ]);
            setControl('custom_car_brand_id', currentValues.custom_car_brand_id || '', []);
            setControl('car_model_id', currentValues.car_model_id || '', [
              Validators.required,
            ]);
            setControl('custom_car_model_id', currentValues.custom_car_model_id || '', []);
            setControl('car_year', currentValues.car_year || '', [
              Validators.required,
              Validators.pattern(/^\d{4}$/),
            ]);
            setControl('car_price', currentValues.car_price || '', [
              Validators.required,
              Validators.pattern(/^[0-9]+$/),
              Validators.min(100000),
            ]);

            this.motorInsuranceService
              .fetchMotorData()
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: (data) => {
                  const types = data.types.filter((type) => type.active_status === '1');
                  const brands = data.brands.filter((brand) => brand.active_status === '1');
                  const insurances = data.category.motorinsurances.filter((ins) => ins.active_status === '1');

                  this.carTypes.set(types);
                  this.carBrands.set(brands);
                  this.carYears.set(data.years);
                  this.motorInsurances.set(insurances);

                  this.setFieldOptions(
                    'car_type_id',
                    types.map((type) => ({
                      value: type.id,
                      label: type.en_title,
                    }))
                  );
                  this.buildCarBrandOptions();
                  this.translate.onLangChange
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe(() => {
                      this.buildCarBrandOptions();
                    });
                  this.setFieldOptions(
                    'car_year',
                    data.years.map((year) => ({
                      value: year,
                      label: year.toString(),
                    }))
                  );
                  this.setFieldOptions(
                    'motor_insurance_id',
                    insurances.map((ins) => ({
                      value: ins.id,
                      label: `${ins.en_title} (${ins.company_name} (${ins.month_money} / ${ins.year_money}))`,
                    }))
                  );

                  if (currentValues.car_brand_id) {
                    this.onCarBrandChange({
                      target: { value: currentValues.car_brand_id },
                    } as unknown as Event);
                  }
                },
                error: (err) => console.error('Error fetching motor data:', err),
              });
            break;

          case 'property':
            setControl(
              'building_type_id',
              currentValues.building_type_id || '',
              [Validators.required]
            );
            setControl(
              'building_country_id',
              currentValues.building_country_id || '',
              [Validators.required]
            );
            setControl('building_price', currentValues.building_price || '', [
              Validators.required,
              Validators.pattern(/^[0-9]+$/),
              Validators.min(500000),
            ]);

            this.buildingInsuranceService
              .fetchBuildingData()
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: (data) => {
                  const types = data.types.filter((type) => type.active_status === '1');
                  const countries = data.countries.filter((country) => country.active_status === '1');
                  const insurances = data.category.buildinginsurances.filter((ins) => ins.active_status === '1');

                  this.buildingTypes.set(types);
                  this.buildingCountries.set(countries);
                  this.buildingInsurances.set(insurances);

                  this.setFieldOptions(
                    'building_type_id',
                    types.map((type) => ({
                      value: type.id,
                      label: type.en_title,
                    }))
                  );
                  this.setFieldOptions(
                    'building_country_id',
                    countries.map((country) => ({
                      value: country.id,
                      label: country.en_title,
                    }))
                  );
                  this.setFieldOptions(
                    'building_insurance_id',
                    insurances.map((ins) => ({
                      value: ins.id,
                      label: `${ins.en_title} (${ins.company_name} (${ins.month_money} / ${ins.year_money}))`,
                    }))
                  );

                  if (currentValues.building_type_id) {
                    this.onBuildingTypeChange({
                      target: { value: currentValues.building_type_id },
                    } as unknown as Event);
                  }
                },
                error: (err) =>
                  console.error('Error fetching building data:', err),
              });
            break;

          case 'jop':
            setControl('jop_title', currentValues.jop_title || '', [
              Validators.required,
            ]);
            setControl(
              'custom_jop_title',
              currentValues.custom_jop_title || '',
              []
            );
            setControl('jop_price', currentValues.jop_price || '', [
              Validators.required,
              Validators.min(50000),
              Validators.max(1000000),
            ]);
            setControl('jop_main_id', currentValues.jop_main_id || '', [
              Validators.required,
            ]);
            setControl('jop_second_id', currentValues.jop_second_id || '', []);

            this.setFieldOptions(
              'jop_title',
              this.jobTitleOptions.map((option) => ({
                value:
                  this.translate.currentLang() === 'ar' ? option.ar : option.en,
                label:
                  this.translate.currentLang() === 'ar' ? option.ar : option.en,
              }))
            );
            break;
        }
      } else {
        setControl('selectedPolicy', currentValues.selectedPolicy || '', [
          Validators.required,
        ]);
        setControl('message', currentValues.message || '', [
          Validators.required,
          Validators.minLength(10),
        ]);
      }
    }

    this.claimForm.updateValueAndValidity();
    this.claimForm.markAsUntouched();
    this.controlNames.set(Object.keys(this.claimForm.controls));
  }

  onCarBrandChange(event: Event): void {
    const brandId = +(event.target as HTMLSelectElement).value;
    const models = this.motorInsuranceService.getModelsByBrand(brandId);
    this.carModels.set(models);
    this.setFieldOptions('car_model_id', [
      ...models.map((model) => ({
        value: model.id,
        label: model.en_title,
      })),
      { value: 'Others', label: this.translate.instant('pages.home_form.options.other') },
    ]);
    const selectedValue = (event.target as HTMLSelectElement).value;
    const otherOption = '15';
    this.showCustomCarBrandId.set(selectedValue === otherOption);

    if (this.showCustomCarBrandId()) {
      this.claimForm.get('custom_car_brand_id')?.setValidators([Validators.required]);
    } else {
      this.claimForm.get('custom_car_brand_id')?.clearValidators();
      this.claimForm.get('custom_car_brand_id')?.setValue('');
    }
    this.claimForm.get('custom_car_brand_id')?.updateValueAndValidity();
  }

  onCarModelChange(event: Event): void {
    const selectedValue = (event.target as HTMLSelectElement).value;
    const otherOption = 'Others';
    this.showCustomCarModelsId.set(selectedValue === otherOption);
    if (this.showCustomCarBrandId()) {
      this.claimForm.get('custom_car_model_id')?.setValidators([Validators.required]);
    } else {
      this.claimForm.get('custom_car_model_id')?.clearValidators();
      this.claimForm.get('custom_car_model_id')?.setValue('');
    }
    this.claimForm.get('custom_car_model_id')?.updateValueAndValidity();
  }

  onBuildingTypeChange(event: Event): void {
    const typeId = +(event.target as HTMLSelectElement).value;
    const countries = this.buildingInsuranceService.getCountriesByType(typeId);
    this.filteredBuildingCountries.set(countries);
    this.claimForm.get('building_country_id')?.patchValue('');
    this.setFieldOptions(
      'building_country_id',
      countries.map((country) => ({
        value: country.id,
        label: country.en_title,
      }))
    );
  }

  updateUserData(): void {
    const status = this.userDataStatus();
    if (
      Object.values(status).some((s) => s === false) &&
      this.authService.isAuthenticated()
    ) {
      const updateFormData = new FormData();
      updateFormData.append('user_id', String(this.authService?.getUserId()));
      (Object.keys(status) as (keyof typeof status)[]).forEach((key) => {
        if (!status[key]) {
          const value = this.claimForm.get(key)?.value;
          if (value) {
            updateFormData.append(key, value);
          }
        }
      });
      this.authService.updateUserData(updateFormData).subscribe({
        next: () => {
          const userData = this.authService.getUserData();
          let dataNeedUpdate = formDataToObject(updateFormData);
          dataNeedUpdate = { name: dataNeedUpdate['fullName'], user_id: dataNeedUpdate['user_id'] };

          if (userData) {
            const updatedUserData = { ...userData, ...dataNeedUpdate };
            this.authStorage.saveUserData(updatedUserData);
          }
        },
        error: (err: HttpErrorResponse) => {
          console.log('error while updating user data after lead creation', err);
        },
      });
    }
  }

  onNextStep(): void {
    this.claimForm.markAllAsTouched();
    const step1Fields = ['fullName', 'email', 'phoneNumber'];
    const isStep1Valid = step1Fields.every(
      (field) => this.claimForm.get(field)?.valid
    );

    if (isStep1Valid) {
      this.isLoadingNext.set(true);
      if (!this.authStorage.isAuthenticated()) {
        const registerData = {
          name: this.claimForm.value.fullName,
          email: this.claimForm.value.email,
          phone: this.claimForm.value.phoneNumber,
        };

        this.authService
          .register(registerData)
          .pipe(
            catchError((error: HttpErrorResponse) => {
              console.error('Registration error:', error);
              this.isLoadingNext.set(false);
              let errorMessage = this.translate.instant(
                'pages.home_form.errors.registration_failed'
              );

              if (
                (error.status === 422 || error.status === 400) &&
                error.error?.errors
              ) {
                if (error.error.errors.email) {
                  errorMessage += `\n- ${this.translate.instant(
                    'pages.home_form.errors.email_exist'
                  )}`;
                }
                if (error.error.errors.phone) {
                  errorMessage += `\n- ${this.translate.instant(
                    'pages.home_form.errors.phone_exist'
                  )}`;
                }
                this.alertService.showGeneral({
                  messages: [errorMessage + '\n'],
                  buttonLabel: this.translate.instant(
                    'pages.home_form.errors.login'
                  ),
                  redirectRoute: `/${this.authService.getCurrentLang()}/login`,
                });
              } else {
                alert(
                  this.translate.instant(
                    'pages.home_form.errors.unexpected_error'
                  )
                );
              }
              return new Observable((observer) => observer.error(error));
            })
          )
          .subscribe({
            next: (response: unknown) => {
              const res = response as { user: import('../../../core/services/auth/auth-storage.service').UserData };
              this.authStorage.saveUserData(res.user);
              this.claimForm.patchValue({ user_id: res.user.id });
              this.fetchUserPolicies().subscribe({
                next: () => {
                  this.currentStep.set(2);
                  this.updateFormFields();
                  this.isLoadingNext.set(false);
                },
                error: () => {
                  this.isLoadingNext.set(false);
                },
              });
            },
          });
      } else {
        this.fetchUserPolicies().subscribe({
          next: () => {
            this.currentStep.set(2);
            this.updateFormFields();
            this.isLoadingNext.set(false);
          },
          error: () => {
            this.isLoadingNext.set(false);
          },
        });
        this.updateUserData();
      }
    } else {
      this.markFormGroupTouched();
      console.warn('Step 1 form is invalid. Please check the fields.');
    }
  }

  onSelect(option: DropdownOption): void {
    this.isManualPolicy.set(false);
    this.claimForm.patchValue({ selectedPolicy: option.code });
    this.updateFormFields();
  }

  onManualPolicyAdd(): void {
    this.isManualPolicy.set(true);
    this.claimForm.get('selectedPolicy')?.patchValue('');
    this.updateFormFields();
  }

  onSubmit(): void {
    console.log('any');

    this.claimForm.markAllAsTouched();
    console.log(this.claimForm.value);
    if (this.claimForm.valid) {
      this.isLoadingSubmit.set(true);
      const formValue = this.claimForm.value;
      const activeType =
        this.insuranceTypes().find((type) => type.active)?.id || 'medical';
      let submissionObservable: Observable<unknown>;
      let payload: Record<string, unknown> = {
        name: formValue.fullName,
        email: formValue.email,
        phone: formValue.phoneNumber,
        user_id:
          formValue.user_id ||
          this.authStorage.getUserData()?.id?.toString() ||
          '',
        status: 'requested',
        category_id: this.categoryIds[activeType].toString(),
        medical_insurance_id: formValue.medical_insurance_id,
        motor_insurance_id: formValue.motor_insurance_id,
        building_insurance_id: formValue.building_insurance_id,
      };

      if (this.isManualPolicy()) {
        payload['description'] = formValue.notes;
        switch (activeType) {
          case 'medical':
            payload['birthdate'] = this.formatDateToYMD(formValue.birthdate);
            payload['gender'] = formValue.gender;
            payload['medical_insurance_number'] = formValue.insurancePolicyNumber;
            break;
          case 'car': {
            const otherBrandOption = '15';
            const otherModelOption = 'Others';
            payload['car_type_id'] = formValue.car_type_id;
            payload['car_brand_id'] = formValue.car_brand_id === otherBrandOption ? null : formValue.car_brand_id;
            payload['motor_insurance_number'] = formValue.insurancePolicyNumber;
            const selectedBrand = this.carBrands().find(
              (b) => b.id === +formValue.car_brand_id
            );
            payload['car_brand'] = selectedBrand ? selectedBrand.en_title : formValue.custom_car_brand_id;
            payload['car_model_id'] = formValue.car_model_id === otherModelOption ? null : formValue.car_model_id;
            const selectedModel = this.carModels().find(
              (m) => m.id === +formValue.car_model_id
            );
            payload['car_model'] = selectedModel ? selectedModel.en_title : formValue.custom_car_model_id;
            payload['car_year'] = formValue.car_year;
            payload['car_price'] = formValue.car_price;
            break;
          }
          case 'property': {
            payload['building_type_id'] = formValue.building_type_id;
            payload['building_type'] = this.buildingTypes().find(
              (type) => type.id === +formValue.building_type_id
            )?.en_title;
            payload['building_country_id'] = formValue.building_country_id;
            const selectedCountry = this.buildingCountries().find(
              (c) => c.id === +formValue.building_country_id
            );
            if (selectedCountry) {
              payload['building_country'] = selectedCountry.en_title;
            }
            payload['building_price'] = formValue.building_price;
            payload['building_insurance_number'] = formValue.insurancePolicyNumber;
            break;
          }
          case 'jop': {
            payload['description'] = formValue.notes;
            const othersOption =
              this.translate.currentLang() === 'ar' ? 'آخرون' : 'Others';
            const jobTitle =
              formValue.jop_title === othersOption
                ? formValue.custom_jop_title
                : formValue.jop_title;
            payload['jop_title'] = jobTitle;
            payload['jop_price'] = formValue.jop_price;

            if (this.selectedMainIdFile()) {
              payload['jop_main_id'] = this.selectedMainIdFile();
            }
            if (this.selectedSecondIdFile()) {
              payload['jop_second_id'] = this.selectedSecondIdFile();
            }
            break;
          }
          default:
            console.error(
              'Unknown active insurance type for manual submission.'
            );
            alert(
              this.translate.instant(
                'pages.home_form.errors.invalid_insurance_type'
              )
            );
            this.isLoadingSubmit.set(false);
            return;
        }

        payload = this.removeNulls(payload);

        switch (activeType) {
          case 'medical':
            submissionObservable =
              this.medicalInsuranceService.createMedicalClaim(payload);
            break;
          case 'car':
            submissionObservable =
              this.motorInsuranceService.createMotorClaim(payload);
            break;
          case 'property':
            submissionObservable =
              this.buildingInsuranceService.createBuildingClaim(payload);
            break;
          case 'jop':
            submissionObservable = this.jopPolicyService.createJobClaim(
              this.createJobClaimFormData(payload)
            );
            break;
        }
      } else {
        payload['description'] = formValue.message;
        const policiesData = this.userPolicies();
        const selectedPolicy = policiesData
          ? (
            (activeType === 'medical'
              ? policiesData.medical
              : activeType === 'car'
                ? policiesData.motor
                : activeType === 'jop'
                  ? policiesData.jop
                  : policiesData.building) || []
          ).find((policy) => {
            const fieldName =
              activeType === 'car'
                ? 'motor_insurance_number'
                : activeType === 'property'
                  ? 'building_insurance_number'
                  : activeType === 'jop'
                    ? 'jop_insurance_number'
                    : 'medical_insurance_number';
            return policy[fieldName] === formValue.selectedPolicy;
          })
          : null;

        if (selectedPolicy) {
          console.log('Selected Policy:', selectedPolicy);

          const mappedType =
            activeType === 'car'
              ? 'motor'
              : activeType === 'property'
                ? 'building'
                : activeType === 'jop'
                  ? 'jop'
                  : 'medical';

          payload[`${mappedType}_insurance_id`] =
            selectedPolicy[`${mappedType}_insurance_id`];
          payload[`${mappedType}_insurance_number`] =
            selectedPolicy[`${mappedType}_insurance_number`];

          if (mappedType === 'jop') {
            payload[`admin_jop_insurance_number`] =
              selectedPolicy[`admin_jop_insurance_number`] || selectedPolicy[`admin_medical_insurance_number`];
          } else {
            payload[`admin_${mappedType}_insurance_number`] =
              selectedPolicy[`admin_${mappedType}_insurance_number`];
          }

          if (selectedPolicy['payment_method']) {
            payload['payment_method'] = selectedPolicy['payment_method'];
          }

          if (activeType === 'car') {
            console.log('Adding car specific fields:', selectedPolicy);
            payload['car_type_id'] = selectedPolicy['car_type_id'];
            payload['car_type'] = selectedPolicy['car_type'];
            payload['car_brand_id'] = selectedPolicy['car_brand_id'];
            payload['car_brand'] = selectedPolicy['car_brand'];
            payload['car_model_id'] = selectedPolicy['car_model_id'];
            payload['car_model'] = selectedPolicy['car_model'];
            payload['car_year'] = selectedPolicy['car_year'];
            payload['car_price'] = selectedPolicy['car_price'];
          } else if (activeType === 'property') {
            console.log('Adding property specific fields:', selectedPolicy);
            payload['building_type_id'] = selectedPolicy['building_type_id'];
            payload['building_type'] = selectedPolicy['building_type'];
            payload['building_country_id'] =
              selectedPolicy['building_country_id'];
            payload['building_country'] = selectedPolicy['building_country'];
            payload['building_price'] = selectedPolicy['building_price'];
            payload['building_insurance_id'] =
              selectedPolicy['building_insurance_id'];
          } else if (activeType === 'medical') {
            console.log('Adding medical specific fields:', selectedPolicy);
            payload['birthdate'] = this.formatDateToYMD(
              String(selectedPolicy['birthdate'] ?? '')
            );
            payload['gender'] = selectedPolicy['gender'];
            payload['medical_insurance_id'] =
              selectedPolicy['medical_insurance_id'];
          } else if (activeType === 'jop') {
            console.log('Adding jop specific fields:', selectedPolicy);
            payload['jop_title'] = selectedPolicy['jop_title'];
          }
        } else {
          console.warn('Selected policy not found in user policies');
        }

        let genericSubmitEndpoint: string;
        switch (activeType) {
          case 'medical':
            genericSubmitEndpoint = `${this.baseUrl}app-claims/claim-medical-store`;
            break;
          case 'car':
            genericSubmitEndpoint = `${this.baseUrl}app-claims/claim-motor-store`;
            break;
          case 'property':
            genericSubmitEndpoint = `${this.baseUrl}app-claims/claim-building-store`;
            break;
          case 'jop':
            genericSubmitEndpoint = `${this.baseUrl}app-claims/claim-jop-store`;
            break;
          default:
            console.error(
              'Unknown active insurance type for non-manual submission.'
            );
            alert(
              this.translate.instant(
                'pages.home_form.errors.invalid_insurance_type'
              )
            );
            this.isLoadingSubmit.set(false);
            return;
        }
        payload = this.removeNulls(payload);
        submissionObservable = this.http.post(genericSubmitEndpoint, payload);
      }

      submissionObservable.subscribe({
        next: (response) => {
          console.log('Form submitted successfully:', response);
          this.alertService.showGeneral({
            messages: [
              this.translate.instant('pages.home_form.success.claim_submitted'),
            ],
          });
          this.resetForm();
          this.isLoadingSubmit.set(false);
          this.router.navigate([
            `/${this.authService.getCurrentLang()}/claims`,
          ]);
        },
        error: (error) => {
          console.error('Submission error:', error);
          this.alertService.showGeneral({
            messages: [
              this.translate.instant(
                'pages.home_form.errors.submission_failed'
              ),
            ],
            buttonLabel: this.translate.instant('pages.home_form.errors.login'),
            redirectRoute: `/${this.authService.getCurrentLang()}/login`,
          });
          this.isLoadingSubmit.set(false);
        },
        complete: () => {
          setTimeout(() => {
            this.alertService.hide();
          }, 2000);
        },
      });
    } else {
      const invalidFields: Record<string, unknown> = {};
      Object.keys(this.claimForm.controls).forEach((key) => {
        const control = this.claimForm.get(key);
        if (control?.invalid) {
          invalidFields[key] = {
            value: control.value,
            errors: control.errors,
          };
        }
      });
      console.warn('Form is invalid. Invalid fields:', invalidFields);
      this.markFormGroupTouched();
      console.warn('Form is invalid. Please check the fields.');
    }
  }

  private resetForm(): void {
    this.claimForm.reset();
    this.currentStep.set(1);
    this.isManualPolicy.set(false);
    this.prefillUserData();
    this.updateFormFields();
    this.carTypes.set([]);
    this.carBrands.set([]);
    this.carModels.set([]);
    this.carYears.set([]);
    this.motorInsurances.set([]);
    this.medicalInsurances.set([]);
    this.buildingTypes.set([]);
    this.buildingCountries.set([]);
    this.filteredBuildingCountries.set([]);
    this.buildingInsurances.set([]);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.claimForm.controls).forEach((key) => {
      const control = this.claimForm.get(key);
      control?.markAsTouched();
      control?.updateValueAndValidity();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.claimForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required'])
        return this.translate.instant(
          `pages.home_form.errors.${fieldName}_required`
        );
      if (field.errors['email'])
        return this.translate.instant('pages.home_form.errors.email_invalid');
      if (field.errors['minlength'])
        return this.translate.instant(
          `pages.home_form.errors.${fieldName}_minlength`,
          { length: field.errors['minlength'].requiredLength }
        );
      if (field.errors['pattern']) {
        if (fieldName === 'phoneNumber')
          return this.translate.instant('pages.home_form.errors.phone_invalid');
        if (fieldName === 'birthdate')
          return this.translate.instant(
            'pages.home_form.errors.birthdate_invalid'
          );
        if (fieldName === 'car_year')
          return this.translate.instant(
            'pages.home_form.errors.car_year_invalid'
          );
        if (
          fieldName === 'car_price' ||
          fieldName === 'building_price' ||
          fieldName === 'jop_price'
        )
          return this.translate.instant(
            'pages.home_form.errors.car_price_invalid'
          );
        return this.translate.instant(
          `pages.home_form.errors.${fieldName}_invalid`
        );
      }
      if (
        field.errors['min'] &&
        fieldName === 'building_price'
      ) {
        return this.translate.instant('pages.home_form.errors.price_min', {
          min: 500000,
        });
      } else if (
        field.errors['min'] &&
        fieldName === 'car_price'
      ) {
        return this.translate.instant('pages.home_form.errors.car_price_min', {
          min: 100000,
        });
      }
      if (field.errors['min'] && fieldName === 'jop_price') {
        return this.translate.instant('pages.home_form.errors.job_price_min', {
          min: 50000,
        });
      }
      if (field.errors['max'] && fieldName === 'jop_price') {
        return this.translate.instant('pages.home_form.errors.price_max', {
          max: 1000000,
        });
      }
    }
    return '';
  }

  getFieldDisplayName(fieldName: string): string {
    return this.translate.instant(`pages.home_form.fields.${fieldName}`);
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.claimForm.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  onJobTitleChange(event: Event): void {
    const selectedValue = (event.target as HTMLSelectElement).value;
    const othersOption =
      this.translate.currentLang() === 'ar' ? 'آخرون' : 'Others';
    this.showCustomJobTitle.set(selectedValue === othersOption);

    if (this.showCustomJobTitle()) {
      this.claimForm
        .get('custom_jop_title')
        ?.setValidators([Validators.required, Validators.minLength(2)]);
    } else {
      this.claimForm.get('custom_jop_title')?.clearValidators();
      this.claimForm.get('custom_jop_title')?.setValue('');
    }
    this.claimForm.get('custom_jop_title')?.updateValueAndValidity();
  }

  onMainIdFileSelect(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (file) {
      const uploadError = validateUploadFile(file);
      if (uploadError) {
        this.alertService.showNotification({ translationKeys: { message: uploadErrorKey(uploadError) } });
        target.value = '';
        return;
      }
      this.selectedMainIdFile.set(file);
      this.claimForm.get('jop_main_id')?.setValue(file.name);
      this.claimForm.get('jop_main_id')?.markAsTouched();
    }
  }

  onSecondIdFileSelect(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (file) {
      const uploadError = validateUploadFile(file);
      if (uploadError) {
        this.alertService.showNotification({ translationKeys: { message: uploadErrorKey(uploadError) } });
        target.value = '';
        return;
      }
      this.selectedSecondIdFile.set(file);
      this.claimForm.get('jop_second_id')?.setValue(file.name);
    }
  }

  triggerFileInput(inputId: string): void {
    const fileInput = this.document.getElementById(inputId) as HTMLInputElement;
    fileInput?.click();
  }

  private createJobClaimFormData(payload: Record<string, unknown>): FormData {
    const formData = new FormData();

    Object.keys(payload).forEach((key) => {
      if (
        key !== 'jop_main_id' &&
        key !== 'jop_second_id' &&
        payload[key] !== null &&
        payload[key] !== undefined
      ) {
        formData.append(key, payload[key].toString());
      }
    });

    if (payload['jop_main_id'] instanceof File) {
      formData.append('jop_main_id', payload['jop_main_id']);
    }
    if (payload['jop_second_id'] instanceof File) {
      formData.append('jop_second_id', payload['jop_second_id']);
    }

    return formData;
  }

  private removeNulls(obj: Record<string, unknown>): Record<string, unknown> {
    if (!obj || typeof obj !== 'object') return obj;
    Object.keys(obj).forEach((key) => {
      if (obj[key] === null) {
        delete obj[key];
      }
    });
    return obj;
  }
  private formatDateToYMD(dateString: string): string {
    if (!dateString) return '';

    // If already in YYYY-MM-DD format, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }

    // If in DD-MM-YYYY format, convert to YYYY-MM-DD
    const parts = dateString.split(/[-/]/);
    if (parts.length === 3) {
      if (parts[0].length === 2 && parts[2].length === 4) {
        // DD-MM-YYYY or DD/MM/YYYY format
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      } else if (parts[0].length === 4 && parts[2].length === 2) {
        // YYYY-MM-DD format (but might have wrong separator)
        return `${parts[0]}-${parts[1]}-${parts[2]}`;
      }
    }

    return dateString; // fallback
  }
  preventNonNumeric(event: KeyboardEvent): void {
    const allowedKeys = [
      'Backspace',
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'Delete',
    ];
    if (!/[0-9]/.test(event.key) && !allowedKeys.includes(event.key)) {
      event.preventDefault();
    }
  }

  preventNumbers(event: KeyboardEvent): void {
    const key = event.key;
    if (!isNaN(Number(key)) && key !== ' ') {
      event.preventDefault();
    }
  }
  // Update the restrictToLetters method
  restrictToLetters(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    // Remove any numbers from the input value
    const filteredValue = value.replace(/[0-9]/g, '');
    if (value !== filteredValue) {
      input.value = filteredValue;
      this.claimForm.get('fullName')?.setValue(filteredValue); // Changed 'name' to 'fullName'
    }
  }

  // Add a new method to restrict phone numbers to Egyptian format
  restrictToEgyptianPhone(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    // Remove any non-numeric characters
    value = value.replace(/[^0-9]/g, '');
    // Ensure the number starts with 010, 011, 012, or 015 and is 11 digits
    if (value.length > 11) {
      value = value.slice(0, 11);
    }
    if (!/^(010|011|012|015)/.test(value)) {
      value = '';
    }
    input.value = value;
    this.claimForm.get('phoneNumber')?.setValue(value);
  }
  RestirctToNumbers(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    // Remove any numbers from the input value
    const filteredValue = value.replace(/[^0-9]/g, '');
    if (value !== filteredValue) {
      input.value = filteredValue;
      this.claimForm.get('phone')?.setValue(filteredValue);
    }
  }
}
