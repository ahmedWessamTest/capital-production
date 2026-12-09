import { CommonModule } from '@angular/common';
import { corporateEndPoints, CorporateDetailsService } from '@core/services/policies/corporate-details.service';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStorageService } from '@core/services/auth/auth-storage.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-add-corporate-unit-form',
  imports: [ReactiveFormsModule, CommonModule, TranslatePipe],
  templateUrl: './add-corporate-unit-form.component.html',
  styleUrl: './add-corporate-unit-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddCorporateUnitFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private corporateDetailsService = inject(CorporateDetailsService);
  private authStorage = inject(AuthStorageService);
  private alertService = inject(AlertService);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);

  form!: FormGroup;
  policyId!: string;
  policyType!: string;
  readonly errorMessages = signal<{ phone: string; email: string } | null>(null);
  readonly isSubmitting = signal(false);

  ngOnInit() {
    this.policyId = this.route.snapshot.paramMap.get('policyId')!;
    this.policyType = this.route.snapshot.paramMap.get('policyType')!;

    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      phone: [
        '',
        [
          Validators.required,
          Validators.pattern(/^01(1|2|5|0)\d{8}$/),
        ],
      ],
      email: ['', [Validators.required, Validators.email]],
    });
  }

  onSubmit() {
    if (this.form.invalid) return;
    this.errorMessages.set(null);
    this.isSubmitting.set(true);
    const corporateType = ('company-' + this.policyType) as corporateEndPoints;

    const body = {
      ...this.form.value,
      user_id: this.authStorage.getUserData()?.id.toString(),
      policy_id: this.policyId,
    };
    this.corporateDetailsService
      .submitCorporateUnit(corporateType, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res.success) {
            this.alertService.showNotification({
              title: this.translate.instant('common.success'),
              messages: [this.translate.instant('pages.add_emp_form.alert.emp_added_success')],
              confirmText: this.translate.instant('common.ok'),
              onDismiss: () => this.alertService.hide(),
            });

            setTimeout(() => {
              this.alertService.hide();
              this.router.navigate(['../'], { relativeTo: this.route });
            }, 2000);
          }
        },
        error: (error) => {
          this.isSubmitting.set(false);
          console.error('Error in corporate unit form:', error);
          this.errorMessages.set(error?.error?.errors ?? null);
        },
      });
  }

  get f() {
    return this.form.controls;
  }
}
