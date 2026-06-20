import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';
import { ContactService } from './contact.service';
import { AuthService } from '../../core/auth/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-contact',
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactComponent implements OnDestroy {
  contactForm: FormGroup;
  loading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private contactService: ContactService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.contactForm = this.fb.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^01[0-9]{9}$/)]],
      message: ['', [Validators.required, Validators.minLength(10)]],
    });
  }

  get firstName(): AbstractControl {
    return this.contactForm.get('firstName') as AbstractControl;
  }

  get lastName(): AbstractControl {
    return this.contactForm.get('lastName') as AbstractControl;
  }

  get email(): AbstractControl {
    return this.contactForm.get('email') as AbstractControl;
  }

  get phone(): AbstractControl {
    return this.contactForm.get('phone') as AbstractControl;
  }

  get message(): AbstractControl {
    return this.contactForm.get('message') as AbstractControl;
  }

  submitContact(): void {
    if (!this.auth.isLoggedIn()) {
      Swal.fire({
        title: 'Login Required 🔐',
        text: 'Please login first to send a message.',
        icon: 'info',
        background: '#f0faff',
        color: '#063b6f',
        showCancelButton: true,
        confirmButtonColor: '#0784c9',
        cancelButtonColor: '#667085',
        confirmButtonText: 'Login now',
        cancelButtonText: 'Cancel',
      }).then((result) => {
        if (result.isConfirmed) {
          this.router.navigate(['/auth']);
        }
      });

      return;
    }

    this.contactForm.markAllAsTouched();

    if (this.contactForm.invalid || this.loading) {
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    const payload = {
      firstName: String(this.contactForm.value.firstName || '').trim(),
      lastName: String(this.contactForm.value.lastName || '').trim(),
      email: String(this.contactForm.value.email || '').trim().toLowerCase(),
      phone: String(this.contactForm.value.phone || '').trim(),
      message: String(this.contactForm.value.message || '').trim(),
    };

    this.contactService
      .sendContactMessage(payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          Swal.fire({
            title: 'Message Sent! 🎉',
            text: 'Your message has been sent successfully.',
            icon: 'success',
            background: '#f0faff',
            color: '#063b6f',
            confirmButtonColor: '#0784c9',
            confirmButtonText: 'Awesome!',
          });

          this.contactForm.reset();
          this.cdr.markForCheck();
        },
        error: (err) => {
          Swal.fire({
            title: 'Oops! 😢',
            text: this.getErrorMessage(err),
            icon: 'info',
            background: '#fffbea',
            color: '#063b6f',
            confirmButtonColor: '#0784c9',
            confirmButtonText: 'Got it!',
          });
        },
      });
  }

  private getErrorMessage(err: any): string {
    const raw = String(
      err?.error ||
        err?.message ||
        err?.error?.message ||
        err?.details ||
        err?.reportMessage ||
        ''
    ).toLowerCase();

    if (
      err?.status === 401 ||
      raw.includes('login') ||
      raw.includes('unauthorized') ||
      raw.includes('not logged')
    ) {
      return 'Please login first to send a message.';
    }

    try {
      const parsed =
        typeof err?.error === 'string' ? JSON.parse(err.error) : err?.error;

      if (parsed?.reportMessage === 'You have no ContactUs points left') {
        return 'You have reached the maximum number of messages allowed. Please delete one from your history to send a new one.';
      }

      if (parsed?.reportMessage) {
        return parsed.reportMessage;
      }
    } catch {}

    if (raw.includes('too many')) {
      return 'Too many messages. Please try again later.';
    }

    if (raw.includes('no contactus points')) {
      return 'You have reached the maximum number of messages allowed. Please delete one from your history to send a new one.';
    }

    if (raw.includes('row-level security') || raw.includes('rls')) {
      return 'Please login first to send a message.';
    }

    return 'Something went wrong. Please try again later.';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}