import { Injectable } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';

import { CacheService } from '../../../cache.service';
import { SupabaseService } from '../../../core/supabase/supabase.service';
import { ContactMessage } from './contact-us.component';

@Injectable({ providedIn: 'root' })
export class ContactUsService {
  private readonly cacheKey = 'contactUs';

  constructor(
    private supabase: SupabaseService,
    private cacheService: CacheService
  ) {}

  getContactUs(forceRefresh = false): Observable<ContactMessage[]> {
    if (!forceRefresh) {
      const cached$ = this.cacheService.getCache<ContactMessage[]>(this.cacheKey);
      if (cached$) return cached$;
    }

    return this.supabase
      .select<any>('contact_messages_api', 'select=*&order=createdAt.desc')
      .pipe(
        map((rows) =>
          (rows || []).map((row: any) => ({
            id: Number(row.id),
            userId: row.userId || row.user_id || '',
            firstName: row.firstName || row.first_name || '',
            lastName: row.lastName || row.last_name || '',
            email: row.email || '',
            phone: row.phone || '',
            message: row.message || '',
            createdAt: row.createdAt || row.created_at || '',
          }))
        ),
        tap((data) => this.cacheService.setCache(this.cacheKey, data))
      );
  }

  deleteContact(id: number): Observable<HttpResponse<string>> {
    return this.supabase.delete('contact_messages', `id=eq.${id}`).pipe(
      tap(() => this.clearCache()),
      map(() => new HttpResponse<string>({ status: 204, body: 'Deleted' }))
    );
  }

  clearCache(): void {
    this.cacheService.clearCache(this.cacheKey);
  }
}