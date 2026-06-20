import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { SupabaseService } from '../../../core/supabase/supabase.service';

export interface NewsletterEmail {
  id: number;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class NewsletterService {
  private emailsSubject = new BehaviorSubject<NewsletterEmail[]>([]);
  emails$ = this.emailsSubject.asObservable();

  constructor(private supabase: SupabaseService) {}

  getAllEmails(): Observable<NewsletterEmail[]> {
    return this.supabase
      .select<any>('newsletter_subscribers_api', 'select=*&order=createdAt.desc')
      .pipe(
        map((rows) =>
          (rows || []).map((row: any) => ({
            id: Number(row.id),
            email: row.email || '',
          }))
        ),
        tap((emails) => this.emailsSubject.next(emails))
      );
  }

  deleteEmail(id: number): Observable<void> {
    return this.supabase.delete('newsletter_subscribers', `id=eq.${id}`).pipe(
      tap(() => {
        const updatedEmails = this.emailsSubject
          .getValue()
          .filter((email) => email.id !== id);

        this.emailsSubject.next(updatedEmails);
      })
    );
  }
}