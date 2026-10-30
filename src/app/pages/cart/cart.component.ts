import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
} from '@angular/core';
import { NgForm } from '@angular/forms';
import { map, take, finalize, switchMap } from 'rxjs/operators';
import { BehaviorSubject, combineLatest, Observable } from 'rxjs';
import Swal from 'sweetalert2';

import { CartService } from './cart.service';
import { CartItem } from './cart.model';

type PromoStatus = 'idle' | 'checking' | 'valid' | 'invalid';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartComponent implements OnInit {
  cartItems$!: Observable<CartItem[]>;
  subtotal$!: Observable<number>;
  finalTotal$!: Observable<number>;

  readonly deliveryFee = 100;

  private readonly promoDiscountSubject = new BehaviorSubject<number>(0);
  readonly promoDiscount$ = this.promoDiscountSubject.asObservable();

  showOrderForm = false;
  isSubmitting = false;

  order = {
    name: '',
    email: '',
    phone1: '',
    phone2: '',
    address: '',
    city: '',
    country: '',
  };

  usePromo = false;
  promoCode = '';

  promoStatus: PromoStatus = 'idle';
  promoMessage = '';
  verifiedPromoCode = '';

  readonly updatingIds = new Set<number>();

  constructor(
    private cartService: CartService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cartItems$ = this.cartService.getCartItems();

    this.subtotal$ = this.cartItems$.pipe(
      map((items) => this.calculateSubtotal(items))
    );

    this.finalTotal$ = combineLatest([
      this.subtotal$,
      this.promoDiscount$,
    ]).pipe(
      map(([subtotal, discount]) => {
        if (subtotal <= 0) return 0;
        return Math.max(0, subtotal - discount) + this.deliveryFee;
      })
    );
  }

  trackById(_: number, item: CartItem): number {
    return item.id;
  }

  isUpdating(id: number): boolean {
    return this.updatingIds.has(id);
  }

  get isPromoValid(): boolean {
    return this.promoStatus === 'valid';
  }

  private calculateSubtotal(items: CartItem[]): number {
    return (items || []).reduce((total, item) => {
      return total + Number(item.price || 0) * Math.max(1, item.quantity || 1);
    }, 0);
  }

  private update(id: number, operation$: Observable<any>): void {
    if (this.updatingIds.has(id)) return;

    this.updatingIds.add(id);

    operation$
      .pipe(
        take(1),
        finalize(() => {
          this.updatingIds.delete(id);
          this.cdr.markForCheck();
        })
      )
      .subscribe();
  }

  increase(item: CartItem): void {
    this.resetPromoBecauseCartChanged();
    this.update(item.id, this.cartService.addDelta(item, 1));
  }

  decrease(item: CartItem): void {
    if ((item.quantity || 1) <= 1) return;

    this.resetPromoBecauseCartChanged();
    this.update(item.id, this.cartService.addDelta(item, -1));
  }

  removeItem(itemId: number): void {
    this.resetPromoBecauseCartChanged();
    this.update(itemId, this.cartService.removeItem(itemId));
  }

  clearCart(): void {
    this.cartService
      .clearCart()
      .pipe(take(1))
      .subscribe(() => {
        this.resetPromoAll();
        this.cdr.markForCheck();
      });
  }

  openOrderModal(): void {
    this.showOrderForm = true;
  }

  closeOrderModal(): void {
    if (this.isSubmitting) return;
    this.showOrderForm = false;
  }

  onUsePromoChanged(checked: boolean): void {
    this.usePromo = checked;

    if (!checked) {
      this.promoCode = '';
      this.resetPromoValidation();
    } else {
      this.resetPromoValidation('Enter your promo code and press Verify.');
    }

    this.cdr.markForCheck();
  }

  onPromoCodeChanged(value: string): void {
    this.promoCode = value || '';

    if (this.promoStatus !== 'idle' || this.promoDiscountSubject.value > 0) {
      this.resetPromoValidation();
    }

    this.cdr.markForCheck();
  }

  onEmailChanged(): void {
    if (this.usePromo && this.promoStatus === 'valid') {
      this.resetPromoValidation(
        'Email changed. Please verify the promo code again.'
      );
      this.cdr.markForCheck();
    }
  }

  verifyPromoCode(): void {
    if (this.isSubmitting || this.promoStatus === 'checking') return;

    const cleanedPromoCode = (this.promoCode || '').trim();

    if (!cleanedPromoCode) {
      this.setPromoInvalid('Please enter a promo code first.');
      return;
    }

    this.promoStatus = 'checking';
    this.promoMessage = 'Checking promo code...';
    this.verifiedPromoCode = '';
    this.promoDiscountSubject.next(0);
    this.cdr.markForCheck();

    this.subtotal$
      .pipe(
        take(1),
        switchMap((subtotal) => {
          return this.cartService
            .validatePromo(cleanedPromoCode, subtotal, this.order.email)
            .pipe(
              map((validation) => ({
                validation,
                subtotal,
              }))
            );
        })
      )
      .subscribe({
        next: ({ validation, subtotal }) => {
          if (!validation.isValid) {
            this.setPromoInvalid(
              validation.message ||
                'Promo code is invalid. No discount will be applied.'
            );
            return;
          }

          const discount = Math.min(
            Math.max(Number(validation.discountAmount || 0), 0),
            subtotal
          );

          this.promoStatus = 'valid';
          this.verifiedPromoCode = cleanedPromoCode;
          this.promoDiscountSubject.next(discount);

          this.promoMessage =
            discount > 0
              ? `Promo applied successfully. You saved ${this.formatMoney(
                  discount
                )}.`
              : validation.message || 'Promo code applied successfully.';

          this.cdr.markForCheck();
        },
        error: (err) => {
          this.setPromoInvalid(
            err?.error ||
              err?.message ||
              'Promo code is invalid. No discount will be applied.'
          );
        },
      });
  }

  submitOrder(form?: NgForm): void {
    if (this.isSubmitting) return;

    if (form?.invalid) {
      form.control.markAllAsTouched();

      Swal.fire({
        icon: 'warning',
        title: 'Missing data',
        text: 'Please complete all required fields.',
        confirmButtonColor: '#0784c9',
      });

      return;
    }

    const cleanedPromoCode = (this.promoCode || '').trim();

    const shouldApplyPromo =
      this.usePromo &&
      cleanedPromoCode &&
      this.isPromoCodeVerified(cleanedPromoCode);

    if (this.usePromo && cleanedPromoCode && !shouldApplyPromo) {
      this.setPromoInvalid(
        'Promo code is invalid or not verified. The order will be submitted without discount.'
      );
    }

    if (this.usePromo && !cleanedPromoCode) {
      this.resetPromoValidation(
        'No promo code entered. The order will be submitted without discount.'
      );
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();

    const payload = {
      ...this.order,
      promoCode: shouldApplyPromo ? cleanedPromoCode : null,
    };

    this.cartService
      .createOrder(payload)
      .pipe(
        take(1),
        finalize(() => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Success',
            text: 'Your order has been successfully placed.',
            confirmButtonColor: '#0784c9',
            timer: 2000,
          });

          this.showOrderForm = false;
          this.resetOrderData();
          this.resetPromoAll();

          this.cdr.markForCheck();
        },
        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text:
              err?.error ||
              err?.message ||
              'An error occurred while placing your order.',
            confirmButtonColor: '#0784c9',
          });
        },
      });
  }

  private isPromoCodeVerified(code: string): boolean {
    return (
      this.promoStatus === 'valid' &&
      this.normalizePromo(this.verifiedPromoCode) === this.normalizePromo(code)
    );
  }

  private resetPromoBecauseCartChanged(): void {
    if (!this.usePromo) return;

    this.resetPromoValidation(
      'Cart changed. Please verify the promo code again.'
    );
  }

  private resetPromoValidation(message = ''): void {
    this.promoStatus = 'idle';
    this.promoMessage = message;
    this.verifiedPromoCode = '';
    this.promoDiscountSubject.next(0);
  }

  private resetPromoAll(): void {
    this.usePromo = false;
    this.promoCode = '';
    this.resetPromoValidation();
  }

  private setPromoInvalid(message: string): void {
    this.promoStatus = 'invalid';
    this.promoMessage = message;
    this.verifiedPromoCode = '';
    this.promoDiscountSubject.next(0);
    this.cdr.markForCheck();
  }

  private resetOrderData(): void {
    this.order = {
      name: '',
      email: '',
      phone1: '',
      phone2: '',
      address: '',
      city: '',
      country: '',
    };
  }

  private normalizePromo(code: string): string {
    return (code || '').trim().toLowerCase();
  }

  private formatMoney(amount: number): string {
    return new Intl.NumberFormat('en-EG', {
      style: 'currency',
      currency: 'EGP',
    }).format(amount);
  }

  private looksLikePromoError(message: string): boolean {
    return /promo|code|coupon|discount|خصم|كوبون/i.test(message || '');
  }
}