import { Injectable } from '@angular/core';
import { Observable, map, switchMap, throwError } from 'rxjs';
import { SupabaseService } from '../../../core/supabase/supabase.service';

export interface CareerApplication {
  id: number;
  name: string;
  phone: string;
  email: string;
  city: string;
  area: string;
  pdfUrl: string;
  pdfPath: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class CareersService {
  constructor(private supabase: SupabaseService) {}

  getAllCareers(): Observable<CareerApplication[]> {
    return this.supabase
      .select<any>('career_applications_api', 'select=*&order=createdAt.desc')
      .pipe(
        map((rows) =>
          (rows || []).map((row: any) => ({
            id: Number(row.id),
            name: row.name || '',
            phone: row.phone || '',
            email: row.email || '',
            city: row.city || '',
            area: row.area || '',
            pdfUrl: row.pdfUrl || row.pdf_url || '',
            pdfPath: row.pdfPath || row.pdf_path || '',
            createdAt: row.createdAt || row.created_at || '',
          }))
        )
      );
  }

  downloadPdf(id: number): Observable<Blob> {
    return this.supabase
      .selectOne<any>(
        'career_applications',
        `select=pdf_path,pdf_url&id=eq.${id}`
      )
      .pipe(
        switchMap((row) => {
          const pdfPath = row?.pdf_path || row?.pdfPath || '';
          const pdfUrl = row?.pdf_url || row?.pdfUrl || '';

          if (pdfPath) {
            return this.supabase.downloadFile('career-pdfs', pdfPath);
          }

          if (pdfUrl) {
            return this.supabase.downloadFileByUrl(pdfUrl);
          }

          return throwError(() => new Error('PDF not found'));
        })
      );
  }

  deleteCareer(id: number): Observable<void> {
    return this.supabase.delete('career_applications', `id=eq.${id}`);
  }
}