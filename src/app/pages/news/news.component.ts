import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnDestroy,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { Subject, takeUntil, finalize } from 'rxjs';
import { NewsService } from './news.service';

type MessageType = 'success' | 'error' | '';

@Component({
  selector: 'app-news',
  templateUrl: './news.component.html',
  styleUrls: ['./news.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsComponent implements OnDestroy {
  isLoading = false;

  message: { type: MessageType; text: string } = {
    type: '',
    text: '',
  };

  newsletterForm: FormGroup;

  private destroy$ = new Subject<void>();
  private messageTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private fb: FormBuilder,
    private newsService: NewsService,
    private cdr: ChangeDetectorRef
  ) {
    this.newsletterForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  get email(): AbstractControl {
    return this.newsletterForm.get('email') as AbstractControl;
  }

  subscribe() {
    if (this.newsletterForm.invalid || this.isLoading) {
      this.newsletterForm.markAllAsTouched();
      return;
    }

    const emailValue = String(this.newsletterForm.value.email || '')
      .trim()
      .toLowerCase();

    this.isLoading = true;
    this.clearMessage();

    this.newsService
      .subscribeToNewsletter({ email: emailValue })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.isLoading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (res) => {
          this.newsletterForm.reset();

          this.showMessage(
            'success',
            res?.message || 'You have successfully subscribed.'
          );
        },
        error: (err) => {
          this.showMessage('error', this.getErrorMessage(err));
        },
      });
  }

  private getErrorMessage(err: any): string {
    const raw = String(
      err?.error ||
        err?.message ||
        err?.error?.message ||
        err?.details ||
        ''
    ).toLowerCase();

    if (err?.status === 409 || raw.includes('duplicate')) {
      return 'This email is already subscribed.';
    }

    if (err?.status === 429) {
      return 'Too many attempts. Please try again later.';
    }

    if (
      err?.status === 401 ||
      err?.status === 403 ||
      err?.code === '42501' ||
      raw.includes('row-level security') ||
      raw.includes('rls')
    ) {
      return 'Subscription is not enabled yet. Please update the Supabase RLS policy.';
    }

    return 'Subscription failed. Please try again.';
  }

  private showMessage(type: MessageType, text: string) {
    this.message = { type, text };
    this.cdr.markForCheck();

    if (this.messageTimer) {
      clearTimeout(this.messageTimer);
    }

    this.messageTimer = setTimeout(() => {
      this.clearMessage();
      this.cdr.markForCheck();
    }, 5000);
  }

  private clearMessage() {
    this.message = { type: '', text: '' };

    if (this.messageTimer) {
      clearTimeout(this.messageTimer);
      this.messageTimer = null;
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();

    if (this.messageTimer) {
      clearTimeout(this.messageTimer);
      this.messageTimer = null;
    }
  }
}