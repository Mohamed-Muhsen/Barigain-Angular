import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-auth-card',
  templateUrl: './auth-card.component.html',
  styleUrls: ['./auth-card.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthCardComponent {
  showLogin = true;
  loading = false;
  error = '';
  submitted = false;

  loginForm: FormGroup;
  signForm: FormGroup;

  showPasswordLogin = false;
  showPasswordSignup = false;
  showPasswordSignupConfirm = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

    this.signForm = this.fb.group(
      {
        firstName: ['', Validators.required],
        lastName: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        password: [
          '',
          [
            Validators.required,
            Validators.minLength(6),
            Validators.pattern(/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/),
          ],
        ],
        confirmPassword: ['', Validators.required],
        gender: ['', Validators.required],
      },
      { validators: passwordMatchValidator }
    );
  }

  toggle(): void {
    this.showLogin = !this.showLogin;
    this.error = '';
    this.submitted = false;
    this.loading = false;

    this.loginForm.reset();
    this.signForm.reset({ gender: '' });

    this.cdr.markForCheck();
  }

  onLogin(): void {
    if (this.loading) return;

    this.submitted = true;
    this.error = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.scrollToTop();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.auth
      .login(this.loginForm.getRawValue())
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          const role = (this.auth.role || '').toLowerCase();
          const isAdmin = role.includes('admin');
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

          if (isAdmin) {
            const target =
              returnUrl && returnUrl.startsWith('/dashboard')
                ? returnUrl
                : '/dashboard/products';

            this.router.navigateByUrl(target);
            return;
          }

          this.router.navigateByUrl('/home');
        },
        error: (err) => {
          this.error = this.getServerError(err, 'login');
          this.scrollToTop();
          this.cdr.markForCheck();
        },
      });
  }

  onSignup(): void {
    if (this.loading) return;

    this.submitted = true;
    this.error = '';

    if (this.signForm.invalid) {
      this.signForm.markAllAsTouched();
      this.scrollToTop();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.auth
      .register(this.signForm.getRawValue())
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          this.showLogin = true;
          this.submitted = false;
          this.error = '';

          this.loginForm.reset();
          this.signForm.reset({ gender: '' });

          this.cdr.markForCheck();
        },
        error: (err) => {
          this.error = this.getServerError(err, 'signup');
          this.scrollToTop();
          this.cdr.markForCheck();
        },
      });
  }

  togglePassword(mode: 'login' | 'signup' | 'signupConfirm'): void {
    if (mode === 'login') {
      this.showPasswordLogin = !this.showPasswordLogin;
    }

    if (mode === 'signup') {
      this.showPasswordSignup = !this.showPasswordSignup;
    }

    if (mode === 'signupConfirm') {
      this.showPasswordSignupConfirm = !this.showPasswordSignupConfirm;
    }

    this.cdr.markForCheck();
  }

  isInvalid(controlName: string, form: FormGroup): boolean {
    const control = form.get(controlName);

    if (!control) return false;

    if (controlName === 'confirmPassword') {
      return (
        (control.invalid || form.hasError('passwordMismatch')) &&
        (control.dirty || control.touched || this.submitted)
      );
    }

    return control.invalid && (control.dirty || control.touched || this.submitted);
  }

  getError(controlName: string, form: FormGroup): string {
    const control = form.get(controlName);

    if (!control) return '';

    if (control.hasError('required')) {
      return 'This field is required.';
    }

    if (controlName === 'email' && control.hasError('email')) {
      return 'Please enter a valid email address.';
    }

    if (controlName === 'password') {
      if (control.hasError('minlength')) {
        const requiredLength = control.errors?.['minlength']?.requiredLength;
        return `Minimum ${requiredLength} characters required.`;
      }

      if (control.hasError('pattern')) {
        return 'Password must include uppercase letter, number and special character.';
      }
    }

    if (controlName === 'confirmPassword' && form.hasError('passwordMismatch')) {
      return 'Passwords do not match.';
    }

    return '';
  }

  private getServerError(err: any, mode: 'login' | 'signup'): string {
    const raw = String(
      err?.error?.message ||
        err?.error ||
        err?.message ||
        err?.details ||
        ''
    ).toLowerCase();

    if (err?.status === 401) {
      return 'Invalid email or password.';
    }

    if (raw.includes('email') && raw.includes('exist')) {
      return 'This email already exists.';
    }

    if (raw.includes('invalid') && mode === 'login') {
      return 'Invalid email or password.';
    }

    if (raw.includes('too many')) {
      return 'Too many attempts. Please try again later.';
    }

    try {
      const parsed =
        typeof err?.error === 'string' ? JSON.parse(err.error) : err?.error;

      if (parsed?.reportMessage) {
        return parsed.reportMessage;
      }

      if (Array.isArray(parsed?.validationErrors)) {
        return parsed.validationErrors.join(' - ');
      }
    } catch {}

    return mode === 'login'
      ? 'Login failed. Please check your email and password.'
      : 'Signup failed. Please check your data and try again.';
  }

  private scrollToTop(): void {
    const container = document.querySelector('.auth-flip-container');
    container?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  goHome(): void {
    this.router.navigateByUrl('/home');
  }
}

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;

  if (!password || !confirmPassword) return null;

  return password === confirmPassword ? null : { passwordMismatch: true };
}