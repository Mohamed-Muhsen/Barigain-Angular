import { Injectable, inject } from '@angular/core';
import { Observable, map, catchError, throwError } from 'rxjs';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { BrowserGuardService } from '../../core/security/browser-guard.service';
import { ClientIdentityService } from '../../core/security/client-identity.service';

export interface SubscribeDto {
  email: string;
}

export interface SubscribeResponse {
  status: number;
  ok: boolean;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NewsService {
  private supabase = inject(SupabaseService);
  private browserGuard = inject(BrowserGuardService);
  private clientIdentity = inject(ClientIdentityService);

  subscribeToNewsletter(data: SubscribeDto): Observable<SubscribeResponse> {
    const email = String(data.email || '').trim().toLowerCase();

    if (!email) {
      return throwError(() => ({
        status: 400,
        error: 'Email is required.',
      }));
    }

    if (!this.browserGuard.canSubmit('newsletter_subscribe', 20, 60 * 60 * 1000)) {
      return throwError(() => ({
        status: 429,
        error: 'Too many attempts. Please try again later.',
      }));
    }

    return this.supabase
      .rpc<any>('subscribe_newsletter', {
        p_email: email,
        p_client_user_id: this.clientIdentity.id,
      })
      .pipe(
        map((res: any) => {
          const data = res?.data ?? res;

          if (data?.ok === false) {
            throw {
              status: data?.status || 400,
              error: data?.message || 'Subscription failed.',
            };
          }

          return {
            status: data?.status || 201,
            ok: true,
            message:
              data?.message ||
              'Welcome to Barigain community. You have successfully subscribed.',
          };
        }),
        catchError((err) => {
          const raw = String(
            err?.error ||
              err?.message ||
              err?.error?.message ||
              err?.details ||
              ''
          ).toLowerCase();

          if (err?.status === 409 || err?.code === '23505' || raw.includes('duplicate')) {
            return throwError(() => ({
              ...err,
              status: 409,
              error: 'This email is already subscribed.',
            }));
          }

          if (err?.status === 429 || raw.includes('too many attempts')) {
            return throwError(() => ({
              ...err,
              status: 429,
              error: 'Too many attempts. Please try again later.',
            }));
          }

          return throwError(() => err);
        })
      );
  }
}