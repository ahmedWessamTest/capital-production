import { animate, style, transition, trigger } from '@angular/animations';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { API_CONFIG } from '@core/conf/api.config';
import { AuthStorageService } from '@core/services/auth/auth-storage.service';
import { LanguageService } from '@core/services/language.service';
import { AlertService } from '@core/shared/alert/alert.service';
import { validateUploadFile, uploadErrorKey } from '@core/utils/file-validation';
import {
  CreatePolicyCommentPayload,
  PoliciesService,
  PolicyComment,
  PolicyCommentsResponse,
} from '@core/services/profile/user-policies.service';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

interface Comment {
  id: number;
  sender: string;
  date: string;
  message: string;
  role: 'user' | 'admin';
  fileUrl?: string | null;
}

@Component({
  selector: 'app-comments-page',

  imports: [CommonModule, ReactiveFormsModule, RouterModule, TranslatePipe],
  templateUrl: './comments-page.component.html',
  styleUrls: ['./comments-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('0.5s ease-in-out', style({ opacity: 1 })),
      ]),
    ]),
  ],
})
export class CommentsPageComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private policiesService = inject(PoliciesService);
  private fb = inject(FormBuilder);
  private languageService = inject(LanguageService);
  private authStorage = inject(AuthStorageService);
  private platformId = inject(PLATFORM_ID);
  private alertService = inject(AlertService);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  readonly commentsContainer = viewChild<ElementRef>('commentsContainer');

  readonly policyId = signal<number | null>(null);
  readonly policyType = signal<'medical' | 'motor' | 'building' | 'jop' | 'job' | null>(null);
  readonly comments = signal<Comment[]>([]);
  commentForm: FormGroup;
  readonly isLoading = signal(true);
  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);
  currentLang$ = this.languageService.currentLanguage$;
  readonly isRTL = this.languageService.isRtl;
  readonly selectedFiles = signal<File[]>([]);
  readonly filePreviewUrls = signal<Record<string, string>>({});
  readonly canComment = signal(false);
  readonly receiver = signal<{ id: number; role: string; name: string } | null>(null);
  API_CONFIG = API_CONFIG;

  constructor() {
    this.commentForm = this.fb.group({
      message: ['', [Validators.required, Validators.minLength(1)]],
    });
  }

  ngOnInit() {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = params.get('policyId');
        const type = params.get('policyType') as
          | 'medical'
          | 'motor'
          | 'building'
          | 'jop'
          | 'job'
          | null;
        if (
          id &&
          type &&
          ['medical', 'motor', 'building', 'jop', 'job'].includes(type)
        ) {
          this.policyId.set(+id);
          this.policyType.set(type === 'job' ? 'jop' : type);

          this.fetchComments();
        } else {
          this.error.set(
            this.translate.instant('pages.comments.errors.invalid_policy')
          );
          this.isLoading.set(false);
        }
      });
  }

  fetchComments() {
    const id = this.policyId();
    const type = this.policyType();
    if (!id || !type) return;

    this.policiesService
      .getPolicyWithComments(id, type)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: PolicyCommentsResponse) => {
          this.comments.set(
            response.policy.comments.map((comment: PolicyComment) => ({
              id: comment.id,
              sender: comment.user_name,
              date: this.formatDate(comment.comment_date),
              message: comment.comment,
              role: comment.user_role as 'user' | 'admin',
              fileUrl: comment.comment_file,
            }))
          );
          this.canComment.set(
            response.policy.active_status === 'pending' &&
            response.policy.comments.length > 0
          );
          const latestAdminComment = response.policy.comments
            .filter((c) => c.user_role !== 'user')
            .sort(
              (a, b) =>
                new Date(b.comment_date).getTime() -
                new Date(a.comment_date).getTime()
            )[0];
          if (latestAdminComment) {
            this.receiver.set({
              id: latestAdminComment.user_id,
              role: latestAdminComment.user_role,
              name: latestAdminComment.user_name,
            });
          }
          this.isLoading.set(false);
          this.scrollToBottom();
        },
        error: (err) => {
          this.error.set(
            this.translate.instant('pages.comments.errors.load_comments')
          );
          this.isLoading.set(false);
          console.error('Error fetching comments:', err);
        },
      });
  }

  formatDate(date: string): string {
    const d = new Date(date);
    return (
      d.toLocaleString(
        this.languageService.getCurrentLanguage() === 'ar' ? 'ar-EG' : 'en-US',
        {
          timeZone: 'Africa/Cairo',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }
      ) || this.translate.instant('pages.comments.na')
    );
  }

  onFileSelect(event: Event) {
    if (!isPlatformBrowser(this.platformId)) return;
    const input = event.target as HTMLInputElement;
    if (input.files) {
      const valid: File[] = [];
      for (const file of Array.from(input.files)) {
        const err = validateUploadFile(file);
        if (err) {
          this.alertService.showNotification({ translationKeys: { message: uploadErrorKey(err) } });
        } else {
          valid.push(file);
        }
      }
      if (valid.length === 0) {
        input.value = '';
      }
      this.selectedFiles.set(valid);
      const previews: Record<string, string> = { ...this.filePreviewUrls() };
      valid.forEach((file) => {
        if (this.isImageFile(file)) {
          previews[file.name] = URL.createObjectURL(file);
        }
      });
      this.filePreviewUrls.set(previews);
    }
  }

  isImageFile(file: File): boolean {
    return file.type.startsWith('image/');
  }

  getFilePreview(file: File): string {
    return this.filePreviewUrls()[file.name] || '';
  }

  triggerFileInput() {
    if (!isPlatformBrowser(this.platformId)) return;
    const fileInput = this.document.getElementById('fileInput') as HTMLInputElement;
    fileInput?.click();
  }

  removeFile(index: number) {
    if (!isPlatformBrowser(this.platformId)) return;
    const files = this.selectedFiles();
    const removedFile = files[index];
    const previews = { ...this.filePreviewUrls() };
    if (previews[removedFile.name]) {
      URL.revokeObjectURL(previews[removedFile.name]);
      delete previews[removedFile.name];
      this.filePreviewUrls.set(previews);
    }
    this.selectedFiles.set(files.filter((_, i) => i !== index));
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  onSubmit() {
    const rec = this.receiver();
    const id = this.policyId();
    const type = this.policyType();
    if (
      !this.canComment() ||
      !this.commentForm.valid ||
      !rec ||
      !id ||
      !type
    )
      return;
    this.isSubmitting.set(true);

    const userData = this.authStorage.getUserData();
    if (!userData) {
      this.error.set(
        this.translate.instant('pages.comments.errors.not_authenticated')
      );
      this.isSubmitting.set(false);
      return;
    }

    const files = this.selectedFiles();
    const payload: CreatePolicyCommentPayload = {
      user_id: userData.id,
      user_role: userData.role as 'user' | 'admin',
      user_name: userData.name,
      comment: this.commentForm.get('message')?.value.trim(),
      reciver_id: rec.id,
      reciver_role: rec.role,
      reciver_name: rec.name,
      request_id: id,
      request_status: 'pending',
      comment_file: files.length > 0 ? files[0] : null,
    };

    const createCommentObservable =
      type === 'medical'
        ? this.policiesService.createMedicalPolicyComment(id, payload)
        : type === 'motor'
          ? this.policiesService.createMotorPolicyComment(id, payload)
          : type === 'jop'
            ? this.policiesService.createJopPolicyComment(id, payload)
            : this.policiesService.createBuildingPolicyComment(id, payload);

    createCommentObservable
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          if (event instanceof HttpResponse) {
            this.commentForm.reset();
            Object.values(this.filePreviewUrls()).forEach((url) =>
              URL.revokeObjectURL(url)
            );
            this.filePreviewUrls.set({});
            this.selectedFiles.set([]);
            const fileInput = this.document.getElementById(
              'fileInput'
            ) as HTMLInputElement;
            if (fileInput) fileInput.value = '';

            this.isSubmitting.set(false);
            this.fetchComments();
          }
        },
        error: (err) => {
          this.error.set(
            this.translate.instant('pages.comments.errors.submit_comment')
          );
          this.isSubmitting.set(false);
          console.error('Error submitting comment:', err);
        },
      });
  }

  scrollToBottom(): void {
    const container = this.commentsContainer();
    if (!isPlatformBrowser(this.platformId) || !container) return;
    setTimeout(() => {
      container.nativeElement.scrollTop =
        container.nativeElement.scrollHeight;
    }, 0);
  }

  getAlignmentClasses(role: string): string {
    if (this.isRTL()) {
      return role === 'user' ? '' : 'flex-row-reverse';
    }
    return role === 'user' ? 'flex-row-reverse' : '';
  }

  ngOnDestroy() {
    if (!isPlatformBrowser(this.platformId)) return;
    Object.values(this.filePreviewUrls()).forEach((url) =>
      URL.revokeObjectURL(url)
    );
  }
}
