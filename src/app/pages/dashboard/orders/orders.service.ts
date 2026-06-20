import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SupabaseService } from '../../../core/supabase/supabase.service';

export interface OrderItem {
  productId: number;
  quantity: number;
  unitPrice: number;
  product: {
    name: string;
    productSize: string;
    productType: string;
    image: string;
    price: number;
  };
}

export interface Order {
  id: string;
  orderNumber?: number;

  name: string;
  email: string;
  phone1: string;
  phone2: string;
  address: string;
  city: string;
  country: string;
  createdAt: string;

  subtotalPrice?: number;
  discountAmount?: number;
  totalPrice: number;

  status?: string;
  paymentStatus?: string;

  promoCode?: string | null;

  orderItems: OrderItem[];
}

export interface PromoCode {
  id: string | number;
  code: string;
  isActive: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  constructor(private supabase: SupabaseService) {}

  getAllOrders(): Observable<Order[]> {
    return this.supabase
      .select<any>('orders_api', 'select=*&order=createdAt.desc')
      .pipe(map((rows) => rows.map((row) => this.fromApi(row))));
  }

  getAllProducts(): Observable<any[]> {
    return this.supabase
      .select<any>(
        'products_api',
        'select=id,name,productSize,productType,price,image'
      )
      .pipe(
        map((rows) =>
          rows.map((row) => ({
            id: Number(row.id),
            name: row.name || '',
            productSize: row.productSize || '',
            productType: row.productType || '',
            price: Number(row.price || 0),
            image: row.image || '',
          }))
        )
      );
  }

  getAllPromoCodes(): Observable<PromoCode[]> {
    return this.supabase
      .select<any>(
        'promo_codes_api',
        'select=id,code,isActive,startsAt,expiresAt&order=createdAt.desc'
      )
      .pipe(
        map((rows) =>
          (rows || [])
            .map((row) => ({
              id: row.id,
              code: String(row.code || '').trim(),
              isActive: Boolean(row.isActive ?? row.is_active),
              startsAt: row.startsAt || row.starts_at || null,
              expiresAt: row.expiresAt || row.expires_at || null,
            }))
            .filter((promo) => this.isPromoAvailable(promo))
        )
      );
  }

  private fromApi(row: any): Order {
    const items = Array.isArray(row.orderItems) ? row.orderItems : [];

    return {
      id: String(row.id),
      orderNumber: Number(row.orderNumber || row.order_number || 0),

      name: row.name || '',
      email: row.email || '',
      phone1: row.phone1 || '',
      phone2: row.phone2 || '',
      address: row.address || '',
      city: row.city || '',
      country: row.country || '',
      createdAt: row.createdAt,

      subtotalPrice: Number(row.subtotalPrice || row.subtotal_price || 0),
      discountAmount: Number(row.discountAmount || row.discount_amount || 0),
      totalPrice: Number(row.totalPrice || row.total_price || 0),

      status: row.status,
      paymentStatus: row.paymentStatus || row.payment_status,

      promoCode: row.promoCode || row.promo_code || null,

      orderItems: items.map((item: any) => ({
        productId: Number(item.productId || item.product_id || 0),
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.unitPrice || item.unit_price || 0),
        product: {
          name: item.product?.name || 'Product',
          productSize: item.product?.productSize || item.product?.product_size || '',
          productType: item.product?.productType || item.product?.product_type || '',
          image: item.product?.image || '',
          price: Number(item.product?.price || item.unitPrice || item.unit_price || 0),
        },
      })),
    };
  }

  private isPromoAvailable(promo: PromoCode): boolean {
    if (!promo.code || !promo.isActive) return false;

    const now = Date.now();

    if (promo.startsAt && new Date(promo.startsAt).getTime() > now) {
      return false;
    }

    if (promo.expiresAt && new Date(promo.expiresAt).getTime() < now) {
      return false;
    }

    return true;
  }
}