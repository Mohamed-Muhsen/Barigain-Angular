import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { catchError, map, switchMap, take, tap } from 'rxjs/operators';
import { SupabaseService, SupabaseAuthSession } from '../supabase/supabase.service';

interface LoginReq { email: string; password: string; }
interface LoginRes { token: string; refreshToken?: string; }
interface RegisterReq { firstName: string; lastName: string; email: string; password: string; confirmPassword: string; gender: string; }
interface JwtPayload { exp?: number; role?: string | string[]; userId?: string; email?: string; firstName?: string; lastName?: string; name?: string; [k: string]: any; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'token';
  private readonly REFRESH_KEY = 'refresh_token';
  private readonly USER_KEY = 'supabase_user';

  private _user: JwtPayload | null = null;
  private userSubject = new BehaviorSubject<JwtPayload | null>(null);
  user$: Observable<JwtPayload | null> = this.userSubject.asObservable();

  constructor(private supabase: SupabaseService, private router: Router) {
    const token = this.token;
    if (token && this.isTokenValid(token)) {
      const saved = this.readSavedUser();
      this._user = this.normalizeUser(saved, token);
      this.userSubject.next(this._user);
      this.refreshProfile().pipe(take(1)).subscribe({ error: () => undefined });
    } else {
      this.clearSession();
    }
  }

  login(data: LoginReq): Observable<LoginRes> {
    return this.supabase.signIn(data.email, data.password).pipe(
      take(1),
      map((session: SupabaseAuthSession) => ({
        token: session.access_token,
        refreshToken: session.refresh_token,
        user: session.user
      })),
      tap(res => this.setToken(res.token, res.refreshToken, res.user)),
      switchMap(res => this.refreshProfile().pipe(
        catchError(() => of(null)),
        map(() => res)
      )),
      tap(res => {
        const role = (this.role || '').toLowerCase();
        const returnUrl = this.getReturnUrlFromState();
        if (returnUrl) this.router.navigateByUrl(returnUrl);
        else this.router.navigate(role.includes('admin') ? ['/dashboard/products'] : ['/home']);
      }),
      map(res => ({ token: res.token, refreshToken: res.refreshToken })),
      catchError(err => throwError(() => err))
    );
  }

  async loginAsync(data: LoginReq): Promise<LoginRes> {
    return firstValueFrom(this.login(data));
  }

  register(data: RegisterReq): Observable<any> {
    return this.supabase.signUp({
      email: data.email,
      password: data.password,
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        gender: data.gender,
        role: 'customer',
        name: `${data.firstName} ${data.lastName}`.trim()
      }
    }).pipe(take(1), catchError(err => throwError(() => err)));
  }

  logout(): void {
    this.clearSession();
  }

  get token(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  isLoggedIn(): boolean {
    const t = this.token;
    return !!t && this.isTokenValid(t);
  }

  get currentUser(): JwtPayload | null {
    return this._user ? { ...this._user } : null;
  }

  get userId(): string {
    if (this.isLoggedIn()) return (this.currentUser as any)?.userId ?? '';
    let guestId = localStorage.getItem('guest_user_id');
    if (!guestId) {
      guestId = crypto.randomUUID();
      localStorage.setItem('guest_user_id', guestId);
    }
    return guestId;
  }

  get userName(): string | null {
    if (!this._user) return null;
    const n = this._user.name || `${this._user.firstName || ''} ${this._user.lastName || ''}`.trim() || this._user.email;
    return n || null;
  }

  get role(): string | null {
    const r = this._user?.role;
    if (Array.isArray(r)) return r[0] || null;
    return r || null;
  }

  hasRole(role: string): boolean {
    const r = this.role;
    const target = role.toLowerCase();
    return !!r && r.toLowerCase() === target;
  }

  sendResetEmail(email: string): Observable<any> {
    return this.supabase.sendPasswordReset(email).pipe(take(1), catchError(err => throwError(() => err)));
  }

  resetPassword(data: { email: string; password: string; token: string }): Observable<any> {
    if (data.token) localStorage.setItem(this.TOKEN_KEY, data.token);
    return this.supabase.updatePassword(data.password).pipe(take(1), catchError(err => throwError(() => err)));
  }

  refreshProfile(): Observable<any | null> {
    if (!this.isLoggedIn() || !this._user?.userId) return of(null);

    return this.supabase.selectOne<any>('profiles', `select=*&id=eq.${this._user.userId}`).pipe(
      tap(profile => {
        if (!profile) return;
        this.applyProfile(profile);
      })
    );
  }

  private setToken(token: string, refresh?: string, user?: any): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    if (refresh) localStorage.setItem(this.REFRESH_KEY, refresh);
    if (user) localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this._user = this.normalizeUser(user || this.readSavedUser(), token);
    this.userSubject.next(this._user);
  }

  private applyProfile(profile: any): void {
    if (!this._user) return;

    const updated = {
      ...this._user,
      email: String(profile.email || this._user.email || '').toLowerCase(),
      firstName: profile.first_name || this._user.firstName || '',
      lastName: profile.last_name || this._user.lastName || '',
      name: profile.full_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || this._user.name,
      role: profile.role || 'customer',
      profile
    } as JwtPayload;

    this._user = updated;
    localStorage.setItem(this.USER_KEY, JSON.stringify(updated));
    this.userSubject.next(updated);
  }

  private clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this._user = null;
    this.userSubject.next(null);
  }

  private isTokenValid(token: string): boolean {
    try {
      const payload = this.parseJwt(token);
      if (!payload?.exp) return false;
      const now = Math.floor(Date.now() / 1000);
      return payload.exp > now;
    } catch {
      return false;
    }
  }

  private parseJwt(token: string): JwtPayload | null {
    try {
      const base64Url = token.split('.')[1] || '';
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const json = atob(padded).split('').map(c => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`).join('');
      return JSON.parse(decodeURIComponent(json));
    } catch {
      return null;
    }
  }

  private readSavedUser(): any | null {
    try { return JSON.parse(localStorage.getItem(this.USER_KEY) || 'null'); }
    catch { return null; }
  }

  private normalizeUser(user: any | null, token: string): JwtPayload {
    const jwt = this.parseJwt(token) || {};
    const metadata = user?.user_metadata || jwt['user_metadata'] || {};
    const appMetadata = user?.app_metadata || jwt['app_metadata'] || {};
    const profile = user?.profile || {};
    const email = String(user?.email || jwt.email || metadata.email || profile.email || '').toLowerCase();
    const role = profile.role || user?.role || appMetadata.role || metadata.role || jwt.role || 'customer';

    return {
      ...jwt,
      userId: user?.id || jwt['sub'] || jwt['userId'] || '',
      email,
      firstName: profile.first_name || metadata.firstName || metadata.first_name || '',
      lastName: profile.last_name || metadata.lastName || metadata.last_name || '',
      name: profile.full_name || metadata.name || `${metadata.firstName || metadata.first_name || ''} ${metadata.lastName || metadata.last_name || ''}`.trim() || email,
      role,
      profile
    };
  }

  private getReturnUrlFromState(): string | null {
    const nav = this.router.getCurrentNavigation();
    const q = nav?.extractedUrl?.queryParams as any;
    return q?.returnUrl || null;
  }
}
