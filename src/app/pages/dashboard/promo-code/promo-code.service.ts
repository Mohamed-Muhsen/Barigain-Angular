import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SupabaseService } from '../../../core/supabase/supabase.service';

export interface PromoCode {
  id: number;
  code: string;
  discountType: 'fixed' | 'percentage';
  discountAmount: number;
  isActive: boolean;
  createdAt?: string;
}

export interface PromoCodePayload {
  code: string;
  discountAmount: number;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class PromoCodesService {
  constructor(private supabase: SupabaseService) {}

  getAll(): Observable<PromoCode[]> {
    return this.supabase
      .select<any>('promo_codes_api', 'select=*&order=createdAt.desc')
      .pipe(
        map((rows) => {
          return (rows || []).map((row: any) => this.fromDb(row));
        })
      );
  }

  add(data: PromoCodePayload): Observable<string> {
    return this.supabase
      .insert<any>('promo_codes', this.toDb(data))
      .pipe(map(() => 'Promo code added successfully'));
  }

  update(id: number, data: PromoCodePayload): Observable<string> {
    return this.supabase
      .update<any>('promo_codes', `id=eq.${id}`, this.toDb(data))
      .pipe(map(() => 'Promo code updated successfully'));
  }

  delete(id: number): Observable<string> {
    return this.supabase
      .delete('promo_codes', `id=eq.${id}`)
      .pipe(map(() => 'Promo code deleted successfully'));
  }

  private fromDb(row: any): PromoCode {
    return {
      id: Number(row.id),
      code: row.code || '',
      discountType: row.discountType || row.discount_type || 'fixed',
      discountAmount: Number(row.discountAmount || row.discount_amount || 0),
      isActive:
        row.isActive !== undefined
          ? Boolean(row.isActive)
          : row.is_active !== undefined
          ? Boolean(row.is_active)
          : true,
      createdAt: row.createdAt || row.created_at || '',
    };
  }

  private toDb(data: PromoCodePayload): Record<string, any> {
    return {
      code: String(data.code || '').trim().toUpperCase(),
      discount_type: 'fixed',
      discount_amount: Number(data.discountAmount || 0),
      is_active: data.isActive !== undefined ? Boolean(data.isActive) : true,
    };
  }
}