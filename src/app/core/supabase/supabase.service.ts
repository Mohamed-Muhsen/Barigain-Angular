import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UploadSecurityService, UploadValidationRule } from '../security/upload-security.service';

export interface SupabaseAuthSession {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  expires_at?: number;
  token_type?: string;
  user?: any;
}

export interface UploadedFileResult {
  url: string;
  path: string;
}

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly url = (environment.supabaseUrl || '').replace(/\/$/, '');
  readonly anonKey = environment.supabaseAnonKey || '';

  constructor(
    private http: HttpClient,
    private uploadSecurity: UploadSecurityService
  ) {}

  private get restUrl(): string {
    return `${this.url}/rest/v1`;
  }

  private get authUrl(): string {
    return `${this.url}/auth/v1`;
  }

  private get storageUrl(): string {
    return `${this.url}/storage/v1`;
  }

  private authToken(): string {
    return localStorage.getItem('token') || this.anonKey;
  }

  private headers(extra?: Record<string, string>): HttpHeaders {
    let headers = new HttpHeaders({
      apikey: this.anonKey,
      Authorization: `Bearer ${this.authToken()}`
    });

    Object.entries(extra || {}).forEach(([key, value]) => {
      headers = headers.set(key, value);
    });

    return headers;
  }

  select<T>(table: string, query = 'select=*'): Observable<T[]> {
    const q = query ? `?${query}` : '';
    return this.http.get<T[]>(`${this.restUrl}/${table}${q}`, { headers: this.headers() });
  }

  selectOne<T>(table: string, query = 'select=*'): Observable<T | null> {
    return this.select<T>(table, query).pipe(map(rows => rows[0] ?? null));
  }

  insert<T>(table: string, data: Record<string, any>, query = 'select=*'): Observable<T> {
    const q = query ? `?${query}` : '';
    return this.http.post<T[]>(`${this.restUrl}/${table}${q}`, data, {
      headers: this.headers({ Prefer: 'return=representation' })
    }).pipe(map(rows => rows[0] as T));
  }

  insertMany<T>(table: string, data: Array<Record<string, any>>, query = 'select=*'): Observable<T[]> {
    const q = query ? `?${query}` : '';
    return this.http.post<T[]>(`${this.restUrl}/${table}${q}`, data, {
      headers: this.headers({ Prefer: 'return=representation' })
    });
  }

  update<T>(table: string, filter: string, data: Record<string, any>, query = 'select=*'): Observable<T> {
    const q = query ? `&${query}` : '';
    return this.http.patch<T[]>(`${this.restUrl}/${table}?${filter}${q}`, data, {
      headers: this.headers({ Prefer: 'return=representation' })
    }).pipe(map(rows => rows[0] as T));
  }

  delete(table: string, filter: string): Observable<void> {
    return this.http.delete<void>(`${this.restUrl}/${table}?${filter}`, { headers: this.headers() });
  }

  rpc<T>(functionName: string, data: Record<string, any> = {}): Observable<T> {
    return this.http.post<T>(`${this.restUrl}/rpc/${functionName}`, data, {
      headers: this.headers({ 'Content-Type': 'application/json' })
    });
  }

  signIn(email: string, password: string): Observable<SupabaseAuthSession> {
    return this.http.post<SupabaseAuthSession>(`${this.authUrl}/token?grant_type=password`, {
      email,
      password
    }, {
      headers: new HttpHeaders({ apikey: this.anonKey })
    });
  }

  signUp(payload: {
    email: string;
    password: string;
    data?: Record<string, any>;
  }): Observable<any> {
    return this.http.post(`${this.authUrl}/signup`, payload, {
      headers: new HttpHeaders({ apikey: this.anonKey })
    });
  }

  sendPasswordReset(email: string): Observable<any> {
    return this.http.post(`${this.authUrl}/recover`, { email }, {
      headers: new HttpHeaders({ apikey: this.anonKey })
    });
  }

  updatePassword(newPassword: string): Observable<any> {
    return this.http.put(`${this.authUrl}/user`, { password: newPassword }, {
      headers: this.headers()
    });
  }

  uploadFile(bucket: string, file: File, folder = '', rule?: UploadValidationRule): Observable<UploadedFileResult> {
    if (rule) this.uploadSecurity.validate(file, rule);

    const safeName = `${Date.now()}-${this.uploadSecurity.safeFileName(file.name)}`;
    const path = `${folder ? folder.replace(/\/$/, '') + '/' : ''}${safeName}`;
    const encodedPath = this.encodePath(path);

    return this.http.post(`${this.storageUrl}/object/${bucket}/${encodedPath}`, file, {
      headers: this.headers({
        'x-upsert': 'false',
        'Content-Type': file.type || 'application/octet-stream'
      }),
      responseType: 'text'
    }).pipe(map(() => ({ url: this.publicFileUrl(bucket, path), path })));
  }

  uploadPublicFile(bucket: string, file: File, folder = '', rule?: UploadValidationRule): Observable<string> {
    return this.uploadFile(bucket, file, folder, rule).pipe(map(result => result.url));
  }

  publicFileUrl(bucket: string, path: string): string {
    return `${this.storageUrl}/object/public/${bucket}/${this.encodePath(path)}`;
  }

  downloadFile(bucket: string, path: string): Observable<Blob> {
    return this.http.get(`${this.storageUrl}/object/${bucket}/${this.encodePath(path)}`, {
      headers: this.headers(),
      responseType: 'blob'
    });
  }

  downloadFileByUrl(url: string): Observable<Blob> {
    return this.http.get(url, { headers: this.headers(), responseType: 'blob' });
  }

  private encodePath(path: string): string {
    return path.split('/').map(part => encodeURIComponent(part)).join('/');
  }
}
