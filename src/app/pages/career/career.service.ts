import { Injectable } from '@angular/core';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { UploadSecurityService } from '../../core/security/upload-security.service';
import { BrowserGuardService } from '../../core/security/browser-guard.service';
import { ClientIdentityService } from '../../core/security/client-identity.service';

@Injectable({ providedIn: 'root' })
export class CareerService {
  constructor(
    private supabase: SupabaseService,
    private uploadSecurity: UploadSecurityService,
    private browserGuard: BrowserGuardService,
    private clientIdentity: ClientIdentityService
  ) {}

  addCareer(formData: FormData): Observable<any> {
    if (!this.browserGuard.canSubmit('career_application', 3, 60 * 60 * 1000)) {
      return throwError(() => ({
        status: 429,
        error:
          'Too many applications from this browser. Please try again later.',
      }));
    }

    const pdf = formData.get('Pdf') as File | null;

    if (!pdf) {
      return throwError(() => ({
        status: 400,
        error: 'PDF CV is required.',
      }));
    }

    return this.supabase
      .uploadFile(
        'career-pdfs',
        pdf,
        'applications',
        this.uploadSecurity.careerPdfRule
      )
      .pipe(
        switchMap((uploaded) =>
          this.supabase.insert<any>('career_applications', {
            name: String(formData.get('Name') || '').trim(),
            phone: String(formData.get('Phone') || '').trim(),
            email: String(formData.get('Email') || '').trim().toLowerCase(),
            city: String(formData.get('City') || '').trim(),
            area: String(formData.get('Area') || '').trim(),
            pdf_url: uploaded.url,
            pdf_path: uploaded.path,
            client_user_id: this.clientIdentity.id,
          })
        ),
        catchError((err) => {
          return throwError(() => err);
        })
      );
  }
}