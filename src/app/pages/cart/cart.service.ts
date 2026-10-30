import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, from, throwError } from 'rxjs';
import { catchError, concatMap, map, mapTo, switchMap, tap, toArray } from 'rxjs/operators';
import { CartItem } from './cart.model';
import { Product } from '../product/product.model';
import { AuthService } from '../../core/auth/auth.service';
import { ProductService } from '../product/product.service';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { ClientIdentityService } from '../../core/security/client-identity.service';
import { BrowserGuardService } from '../../core/security/browser-guard.service';
import { environment } from '../../../environments/environment';
@Injectable({ providedIn: 'root' })
export class CartService {
  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);
  private itemCountSubject = new BehaviorSubject<number>(0);
  private readonly USED_PROMOS_KEY = 'barigain_used_promo_codes';
  private readonly DELIVERY_FEE = 100;

  cartItems$ = this.cartItemsSubject.asObservable();
  itemCount$ = this.itemCountSubject.asObservable();

  constructor(
    private auth: AuthService,
    private productService: ProductService,
    private supabase: SupabaseService,
    private clientIdentity: ClientIdentityService,
    private browserGuard: BrowserGuardService
  ) {
    this.loadCart();

    let wasLoggedIn = this.auth.isLoggedIn();
    this.auth.user$.subscribe(() => {
      const nowLoggedIn = this.auth.isLoggedIn();
      if (!wasLoggedIn && nowLoggedIn) {
        this.migrateGuestCartToServer().subscribe(() => this.loadCart());
      } else {
        this.loadCart();
      }
      wasLoggedIn = nowLoggedIn;
    });
  }

  getCartItems(): Observable<CartItem[]> { return this.cartItems$; }
  getItemCount(): Observable<number> { return this.itemCount$; }
  refreshCart(): void { this.loadCart(); }

  addItem(productId: number, quantity: number): Observable<any> {
    if (this.auth.isLoggedIn()) {
      return this.upsertServerCartItem(productId, quantity).pipe(
        tap(() => this.refreshCart()),
        mapTo(true),
        catchError(err => throwError(() => err))
      );
    }

    return this.productService.getProductById(productId).pipe(
      switchMap(product => {
        if (!product) return throwError(() => new Error('Product not found'));
        const cart: Product[] = this.readLocalCart();
        const existing = cart.find(p => p.id === productId);
        if (existing) existing.quantity = Math.max(1, (existing.quantity || 1) + quantity);
        else cart.push({ ...product, quantity: Math.max(1, quantity) });
        this.writeLocalCart(cart);
        this.nextWith(this.mapLocalToItems(cart));
        return of(true);
      })
    );
  }

  removeItem(itemId: number): Observable<any> {
    if (this.auth.isLoggedIn()) {
      return this.supabase.delete('cart_items', `id=eq.${itemId}`).pipe(
        tap(() => this.refreshCart()),
        mapTo(true),
        catchError(() => of(true))
      );
    }

    const cart = this.readLocalCart().filter(p => p.id !== itemId);
    this.writeLocalCart(cart);
    this.nextWith(this.mapLocalToItems(cart));
    return of(true);
  }

  clearCart(): Observable<any> {
    if (this.auth.isLoggedIn()) {
      return this.supabase.delete('cart_items', `user_id=eq.${this.auth.userId}`).pipe(
        tap(() => this.nextWith([])),
        mapTo(true),
        catchError(() => {
          this.nextWith([]);
          return of(true);
        })
      );
    }

    localStorage.removeItem('cart');
    this.nextWith([]);
    return of(true);
  }

  addDelta(item: CartItem, delta: number): Observable<boolean> {
    const target = Math.max(1, (item.quantity || 1) + delta);

    if (this.auth.isLoggedIn()) {
      return this.supabase.update<any>('cart_items', `id=eq.${item.id}`, { quantity: target }).pipe(
        tap(() => {
          const items = this.cartItemsSubject.value.map(ci => ci.id === item.id ? { ...ci, quantity: target } : ci);
          this.nextWith(items);
        }),
        mapTo(true),
        catchError(() => of(false))
      );
    }

    const cart = this.readLocalCart();
    const idx = cart.findIndex(p => p.id === item.productId);
    if (idx > -1) {
      cart[idx].quantity = target;
      this.writeLocalCart(cart);
      this.nextWith(this.mapLocalToItems(cart));
    }
    return of(true);
  }

  validatePromo(code: string, subtotal: number, email = ''): Observable<{ isValid: boolean; discountAmount: number; message?: string }> {
    const cleaned = (code || '').trim();
    if (!cleaned) return of({ isValid: false, discountAmount: 0 });

    if (this.wasPromoUsedLocally(cleaned)) {
      return of({ isValid: false, discountAmount: 0, message: 'This promo code was already used on this device.' });
    }

    return this.supabase.rpc<any[]>('validate_promo', {
      p_code: cleaned,
      p_subtotal: subtotal,
      p_client_user_id: this.clientIdentity.id,
      p_email: email || null
    }).pipe(
      map(rows => {
        const row = Array.isArray(rows) ? rows[0] : rows;
        return {
          isValid: Boolean(row?.isValid ?? row?.isvalid),
          discountAmount: Number(row?.discountAmount ?? row?.discountamount ?? 0),
          message: row?.message || ''
        };
      }),
      catchError(err => of({ isValid: false, discountAmount: 0, message: err?.error?.message || 'Invalid promo code' }))
    );
  }

createOrder(orderData: {
  name: string;
  email: string;
  phone1: string;
  phone2?: string;
  address: string;
  city: string;
  country: string;
  promoCode?: string | null;
}): Observable<any> {
  const items = this.cartItemsSubject.value;

  if (!items.length) {
    return throwError(() => new Error('Cart is empty'));
  }

  if (!this.browserGuard.canSubmit('create_order', 5, 10 * 60 * 1000)) {
    return throwError(
      () => new Error('Too many order attempts. Please try again later.')
    );
  }

  const promoCode = (orderData.promoCode || '').trim();

  if (promoCode && this.wasPromoUsedLocally(promoCode)) {
    return throwError(
      () => new Error('This promo code was already used on this device.')
    );
  }

  const payloadItems = items.map((item) => ({
    productId: item.productId,
    quantity: Math.max(1, item.quantity || 1),
  }));

  const subtotal = items.reduce((total, item) => {
    return total + Number(item.price || 0) * Math.max(1, item.quantity || 1);
  }, 0);

  const emailPayload = {
    name: orderData.name,
    email: orderData.email,
    phone1: orderData.phone1,
    phone2: orderData.phone2 || '',
    address: orderData.address,
    city: orderData.city,
    country: orderData.country,
    promoCode: promoCode || null,
    subtotal,
    deliveryFee: this.DELIVERY_FEE,
    totalPrice: subtotal + this.DELIVERY_FEE,
    items: items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      image: item.image,
      price: Number(item.price || 0),
      quantity: Math.max(1, item.quantity || 1),
      lineTotal: Number(item.price || 0) * Math.max(1, item.quantity || 1),
    })),
  };

  return this.supabase
    .rpc<string>('create_order', {
      p_name: orderData.name,
      p_email: orderData.email,
      p_phone1: orderData.phone1,
      p_phone2: orderData.phone2 || '',
      p_address: orderData.address,
      p_city: orderData.city,
      p_country: orderData.country,
      p_promo_code: promoCode || null,
      p_items: payloadItems,
      p_client_user_id: this.clientIdentity.id,
      p_customer_notes: '',
    })
    .pipe(
      tap((orderId) => {
        if (promoCode) {
          this.markPromoUsedLocally(promoCode);
        }

        emailPayload['orderId' as keyof typeof emailPayload] = orderId as never;
      }),
switchMap((orderResult: any) => {
  const orderId =
    typeof orderResult === 'string' ? orderResult : orderResult?.id;

  const orderNumber =
    typeof orderResult === 'object'
      ? Number(orderResult?.orderNumber || orderResult?.order_number || 0)
      : 0;

  return this.sendOrderEmail({
    ...emailPayload,
    orderId,
    orderNumber,
  }).pipe(  
          catchError((err) => {
            console.error('Order email failed:', err);
            return of(null);
          }),
          switchMap(() =>
            this.clearCart().pipe(
              map(() => ({
                id: orderId,
              }))
            )
          )
        );
      })
    );
}

private sendOrderEmail(order: any): Observable<any> {
  const functionUrl = `${environment.supabaseUrl}/functions/v1/send-order-email`;

  return from(
    fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: environment.supabaseAnonKey,
        Authorization: `Bearer ${environment.supabaseAnonKey}`,
      },
      body: JSON.stringify({ order }),
    })
  ).pipe(
    switchMap(async (response) => {
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to send order email.');
      }

      return data;
    })
  );
}

  updateQuantity(item: CartItem, newQty: number): Observable<boolean> {
    const current = item.quantity || 1;
    return this.addDelta(item, newQty - current);
  }

  private loadCart(): void {
    if (this.auth.isLoggedIn()) {
      this.fetchServerCart().subscribe({
        next: items => this.nextWith(items),
        error: () => this.nextWith([])
      });
    } else {
      const valid = this.readLocalCart().filter(p => p?.name && Number(this.priceOfProduct(p)) >= 0 && p?.image !== undefined);
      this.nextWith(this.mapLocalToItems(valid));
    }
  }

  private fetchServerCart(): Observable<CartItem[]> {
    return this.supabase.select<any>('cart_items_api', 'select=*&order=createdAt.desc').pipe(
      map(rows => rows.map(row => ({
        id: Number(row.id),
        productId: Number(row.productId || row.product_id),
        productName: row.productName || row.product_name || 'Product',
        image: row.image || '',
        price: Number(row.price || 0),
        quantity: Math.max(1, Number(row.quantity || 1))
      })))
    );
  }

  private upsertServerCartItem(productId: number, quantity: number): Observable<any> {
    const userId = this.auth.userId;
    return this.supabase.selectOne<any>('cart_items', `select=*&user_id=eq.${userId}&product_id=eq.${productId}`).pipe(
      switchMap(row => {
        if (row) {
          return this.supabase.update<any>('cart_items', `id=eq.${row.id}`, {
            quantity: Math.max(1, Number(row.quantity || 1) + quantity)
          });
        }
        return this.supabase.insert<any>('cart_items', {
          user_id: userId,
          product_id: productId,
          quantity: Math.max(1, quantity)
        });
      })
    );
  }

  private migrateGuestCartToServer(): Observable<boolean> {
    const guestCart = this.readLocalCart();
    if (!guestCart.length || !this.auth.isLoggedIn()) return of(true);

    return from(guestCart).pipe(
      concatMap(item => this.upsertServerCartItem(item.id, Math.max(1, item.quantity || 1))),
      toArray(),
      tap(() => localStorage.removeItem('cart')),
      mapTo(true),
      catchError(() => of(false))
    );
  }

  private readLocalCart(): Product[] {
    try { return JSON.parse(localStorage.getItem('cart') || '[]') as Product[]; }
    catch { return []; }
  }

  private writeLocalCart(cart: Product[]): void {
    localStorage.setItem('cart', JSON.stringify(cart));
  }

  private mapLocalToItems(cart: Product[]): CartItem[] {
    return (cart || []).map(it => ({
      id: it.id,
      productId: it.id,
      productName: it.name,
      image: it.image,
      price: this.priceOfProduct(it),
      quantity: Math.max(1, it.quantity || 1)
    }));
  }

  private priceOfProduct(product: Product): number {
    const isOffer = Boolean((product as any).isOffer || (product as any).is_offer);
    if (isOffer && Number(product.stock || 0) > 0) return Number(product.stock || 0);
    return Number(product.price || 0);
  }

  private nextWith(items: CartItem[]): void {
    this.cartItemsSubject.next(items);
    this.updateItemCount();
  }

  private updateItemCount(): void {
    const total = this.cartItemsSubject.value.reduce((t, i) => t + Math.max(1, i.quantity || 1), 0);
    this.itemCountSubject.next(total);
  }

  private normalizePromo(code: string): string {
    return (code || '').trim().toLowerCase();
  }

  private readUsedPromos(): string[] {
    try { return JSON.parse(localStorage.getItem(this.USED_PROMOS_KEY) || '[]') as string[]; }
    catch { return []; }
  }

  private wasPromoUsedLocally(code: string): boolean {
    return this.readUsedPromos().includes(this.normalizePromo(code));
  }

  private markPromoUsedLocally(code: string): void {
    const normalized = this.normalizePromo(code);
    const used = new Set(this.readUsedPromos());
    used.add(normalized);
    localStorage.setItem(this.USED_PROMOS_KEY, JSON.stringify(Array.from(used)));
  }
}