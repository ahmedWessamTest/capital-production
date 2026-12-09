import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  Renderer2,
  OnInit,
  OnDestroy,
  Optional,
} from '@angular/core';
import { FormControl, NgControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { LanguageService } from '../services/language.service';

@Directive({
  selector: '[appFormError]',

})
export class FormErrorDirective implements OnInit, OnDestroy {
  @Input() displayName: string = '';
  private errorContainer: HTMLElement | null = null;
  private hasInteracted = false;
  private statusChangeSubscription?: Subscription;
  private languageSubscription?: Subscription;

  constructor(
    private el: ElementRef,
    @Optional() private control: NgControl,
    private renderer: Renderer2,
    private languageService: LanguageService,
    private translate: TranslateService
  ) { }

  ngOnInit() {
    if (!this.control) {
      return;
    }

    this.createErrorContainer();
    this.subscribeToStatusChanges();
    this.subscribeToLanguageChanges();
  }

  ngOnDestroy() {
    this.statusChangeSubscription?.unsubscribe();
    this.languageSubscription?.unsubscribe();
  }

  private createErrorContainer() {
    const parent = this.el.nativeElement.parentElement;
    if (!parent) return;

    const existingContainer = parent.querySelector('.error-container');
    if (!existingContainer) {
      this.errorContainer = this.renderer.createElement('div');
      this.renderer.addClass(this.errorContainer, 'error-container');
      this.renderer.appendChild(parent, this.errorContainer);
    } else {
      this.errorContainer = existingContainer as HTMLElement;
    }
  }

  private subscribeToStatusChanges() {
    if (this.control?.statusChanges) {
      this.statusChangeSubscription = this.control.statusChanges.subscribe(
        () => {
          this.showError();
        }
      );
    }
  }

  private subscribeToLanguageChanges() {
    this.languageSubscription =
      this.languageService.currentLanguage$.subscribe(() => {
        this.showError();
      });
  }

  @HostListener('focus') onFocus() {
    this.hasInteracted = true;
    this.showError();
  }

  @HostListener('blur') onBlur() {
    this.hasInteracted = true;
    this.showError();
  }

  @HostListener('input') onInput() {
    this.hasInteracted = true;
    this.showError();
  }

  private clearErrorContainer() {
    if (!this.errorContainer) return;
    while (this.errorContainer.firstChild) {
      this.renderer.removeChild(
        this.errorContainer,
        this.errorContainer.firstChild
      );
    }
  }

  private showError() {
    if (!this.control) return;

    const control = this.control.control as FormControl;
    if (!control) return;

    const rawId = String(this.el.nativeElement.id || 'field').replace(
      /[^a-zA-Z0-9_-]/g,
      ''
    );
    const errorId = `error-${rawId || 'field'}`;

    const isInvalidVisible =
      control.invalid && (this.hasInteracted || control.touched || control.dirty);

    this.renderer.setAttribute(
      this.el.nativeElement,
      'aria-invalid',
      isInvalidVisible ? 'true' : 'false'
    );
    if (isInvalidVisible) {
      this.renderer.setAttribute(
        this.el.nativeElement,
        'aria-describedby',
        errorId
      );
    } else {
      this.renderer.removeAttribute(this.el.nativeElement, 'aria-describedby');
    }

    const errorKey = this.getErrorMessageKey();

    if (this.errorContainer && errorKey && isInvalidVisible) {
      this.translate
        .get(errorKey.key, errorKey.params || {})
        .subscribe((message) => {
          if (!this.errorContainer) return;
          this.clearErrorContainer();
          const span = this.renderer.createElement('span');
          this.renderer.addClass(span, 'error-message');
          this.renderer.setAttribute(span, 'id', errorId);
          this.renderer.appendChild(
            span,
            this.renderer.createText(String(message ?? ''))
          );
          this.renderer.appendChild(this.errorContainer, span);
        });
    } else {
      this.renderer.removeClass(this.el.nativeElement, 'error');
      this.clearErrorContainer();
    }
  }

  private getErrorMessageKey(): { key: string; params?: Record<string, string> } | null {
    if (!this.control?.control) return null;

    const control = this.control.control as FormControl;
    const fieldName =
      this.displayName || this.el.nativeElement.placeholder || 'Field';

    if (control.errors?.['required']) {
      return { key: 'ERRORS.REQUIRED', params: { field: fieldName } };
    }

    if (control.errors?.['email']) return { key: 'ERRORS.INVALID_EMAIL' };
    if (control.errors?.['minlength']) {
      return { key: 'ERRORS.MINLENGTH', params: { field: fieldName } };
    }
    if (control.errors?.['pattern']) return { key: 'ERRORS.INVALID_PHONE' };
    if (control.errors?.['negativeNumber']) {
      return { key: 'ERRORS.NEGATIVE_NUMBER' };
    }
    if (control.errors?.['invalidNumber']) {
      return { key: 'ERRORS.INVALID_NUMBER' };
    }

    return null;
  }
}
