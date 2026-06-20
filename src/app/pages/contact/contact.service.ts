import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { AuthService } from '../../core/auth/auth.service';
import { BrowserGuardService } from '../../core/security/browser-guard.service';
import { ClientIdentityService } from '../../core/security/client-identity.service';

@Injectable({ providedIn: 'root' })
export class ContactService {
  constructor(
    private supabase: SupabaseService,
    private auth: AuthService,
    private browserGuard: BrowserGuardService,
    private clientIdentity: ClientIdentityService
  ) {}

  getUserMessages(userId: string): Observable<any[]> {
    return this.supabase
      .select<any>(
        'contact_messages_api',
        `select=*&userId=eq.${userId}&order=createdAt.desc`
      )
      .pipe(map((rows) => rows.map((row) => this.fromDb(row))));
  }

  deleteUserMessage(id: number): Observable<void> {
    return this.supabase.delete('contact_messages', `id=eq.${id}`);
  }

sendContactMessage(data: any): Observable<string> {
  if (!this.auth.isLoggedIn()) {
    return throwError(() => ({
      status: 401,
      error: 'Please login first to send a message.',
    }));
  }

  if (!this.browserGuard.canSubmit('contact_message', 3, 30 * 60 * 1000)) {
    return throwError(() => ({
      status: 429,
      error: 'Too many messages. Please try again later.',
    }));
  }

  const body = {
    user_id: this.auth.userId,
    client_user_id: this.clientIdentity.id,
    first_name: data.firstName || '',
    last_name: data.lastName || '',
    email: data.email || '',
    phone: data.phone || '',
    message: data.message || '',
  };

  return this.supabase.insert<any>('contact_messages', body).pipe(
    map(() => 'Message sent successfully')
  );
}

  private fromDb(row: any): any {
    return {
      id: row.id,
      userId: row.userId || row.user_id,
      firstName: row.firstName || row.first_name,
      lastName: row.lastName || row.last_name,
      email: row.email,
      phone: row.phone,
      message: row.message,
      type: row.type || 'Contact',
      createdAt: row.createdAt || row.created_at,
    };
  }
}