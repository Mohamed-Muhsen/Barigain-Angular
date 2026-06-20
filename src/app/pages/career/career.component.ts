import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Subject, finalize, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';
import { CareerService } from './career.service';

const egyptMobile = /^(010|011|012|015)[0-9]{8}$/;
const MAX_MB = 2;

type CareerForm = {
  name: FormControl<string>;
  phone: FormControl<string>;
  email: FormControl<string>;
  city: FormControl<string>;
  area: FormControl<string>;
  pdf: FormControl<File | null>;
};

@Component({
  selector: 'app-career',
  templateUrl: './career.component.html',
  styleUrls: ['./career.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerComponent implements OnDestroy {
  @ViewChild('cvInput') cvInput?: ElementRef<HTMLInputElement>;

  applyForm = new FormGroup<CareerForm>({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(egyptMobile)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    city: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    area: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    pdf: new FormControl<File | null>(null, {
      validators: [
        Validators.required,
        pdfTypeValidator(),
        pdfSizeValidator(MAX_MB),
      ],
    }),
  });

  selectedFile: File | null = null;
  isSubmitting = false;

  private destroy$ = new Subject<void>();

  constructor(private api: CareerService, private cdr: ChangeDetectorRef) {}

  get f() {
    return this.applyForm.controls;
  }

  onFileSelected(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files && input.files[0] ? input.files[0] : null;

    this.selectedFile = file;
    this.f.pdf.markAsTouched();
    this.f.pdf.markAsDirty();
    this.f.pdf.setValue(file);
    this.f.pdf.updateValueAndValidity();

    this.cdr.markForCheck();
  }

  submit(): void {
    this.applyForm.markAllAsTouched();

    if (this.applyForm.invalid || !this.selectedFile || this.isSubmitting) {
      return;
    }

    const value = this.applyForm.getRawValue();

    const fd = new FormData();
    fd.append('Name', value.name.trim());
    fd.append('Phone', value.phone.trim());
    fd.append('Email', value.email.trim().toLowerCase());
    fd.append('City', value.city.trim());
    fd.append('Area', value.area.trim());
    fd.append('Pdf', this.selectedFile);

    this.isSubmitting = true;
    this.cdr.markForCheck();

    this.api
      .addCareer(fd)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          this.applyForm.reset();
          this.selectedFile = null;

          if (this.cvInput?.nativeElement) {
            this.cvInput.nativeElement.value = '';
          }

          Swal.fire({
            title: 'Application Sent! 🎉',
            text: 'Your application has been submitted successfully.',
            icon: 'success',
            background: '#f0faff',
            color: '#063b6f',
            confirmButtonText: 'Got it!',
            confirmButtonColor: '#0784c9',
          });

          this.cdr.markForCheck();
        },
        error: (err) => {
          Swal.fire({
            title: 'Error',
            text: this.getErrorMessage(err),
            icon: 'error',
            background: '#fff4f4',
            color: '#a30000',
            confirmButtonColor: '#d33',
            confirmButtonText: 'Try Again',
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
        ''
    ).toLowerCase();

    if (raw.includes('too many')) {
      return 'Too many applications from this browser. Please try again later.';
    }

    if (raw.includes('pdf')) {
      return 'Please upload a valid PDF CV.';
    }

    if (raw.includes('row-level security') || raw.includes('rls')) {
      return 'Career applications are not enabled yet. Please update the Supabase RLS policy.';
    }

    return 'Something went wrong. Please try again.';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

function pdfTypeValidator() {
  return (control: AbstractControl<File | null>): ValidationErrors | null => {
    const file = control.value;

    if (!file) return null;

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    return isPdf ? null : { type: true };
  };
}

function pdfSizeValidator(maxMB: number) {
  return (control: AbstractControl<File | null>): ValidationErrors | null => {
    const file = control.value;

    if (!file) return null;

    return file.size <= maxMB * 1024 * 1024 ? null : { size: true };
  };
}