import { Injectable } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { Product } from './product.model';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { UploadSecurityService } from '../../core/security/upload-security.service';

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(
    private supabase: SupabaseService,
    private uploadSecurity: UploadSecurityService
  ) {}

  getAllProducts(): Observable<Product[]> {
    return this.supabase.select<any>('products_api', 'select=*&isOffer=eq.false&order=createdAt.desc')
      .pipe(map(rows => rows.map(row => this.fromDb(row))));
  }

  getOffers(): Observable<Product[]> {
    return this.supabase.select<any>('products_api', 'select=*&isOffer=eq.true&order=createdAt.desc')
      .pipe(map(rows => rows.map(row => this.fromDb(row))));
  }

  getProductById(id: number): Observable<Product | null> {
    return this.supabase.selectOne<any>('products_api', `select=*&id=eq.${id}`)
      .pipe(map(row => row ? this.fromDb(row) : null));
  }

  addProduct(product: any, file?: File, isOffer = false): Observable<Product> {
    const save = (uploaded?: { url: string; path: string }) => this.supabase.insert<any>('products', this.toDb(product, uploaded, isOffer))
      .pipe(map(row => this.fromDb(row)));

    return file
      ? this.supabase.uploadFile('product-images', file, 'products', this.uploadSecurity.productImageRule).pipe(switchMap(uploaded => save(uploaded)))
      : save(product.image ? { url: product.image, path: product.imagePath || '' } : undefined);
  }

  updateProduct(id: number, product: any, file?: File, isOffer = false): Observable<Product> {
    const save = (uploaded?: { url: string; path: string }) => this.supabase.update<any>('products', `id=eq.${id}`, this.toDb(product, uploaded, isOffer))
      .pipe(map(row => this.fromDb(row)));

    return file
      ? this.supabase.uploadFile('product-images', file, 'products', this.uploadSecurity.productImageRule).pipe(switchMap(uploaded => save(uploaded)))
      : save(product.image ? { url: product.image, path: product.imagePath || '' } : undefined);
  }

  deleteProduct(id: number): Observable<void> {
    return this.supabase.delete('products', `id=eq.${id}`);
  }

  private fromDb(row: any): Product {
    return {
      id: Number(row.id),
      name: row.name || '',
      description: row.description || '',
      productType: row.product_type || row.productType || '',
      productSize: row.product_size || row.productSize || '',
      price: Number(row.price || 0),
      stock: Number(row.stock || 0),
      status: row.status || 'Available',
      isOffer: Boolean(row.is_offer ?? row.isOffer),
      image: row.image_url || row.imageUrl || row.image || '',
      quantity: row.quantity
    };
  }

  private toDb(product: any, uploaded?: { url: string; path: string }, isOffer = false): Record<string, any> {
    const db: Record<string, any> = {
      name: product.name || '',
      description: product.description || '',
      product_type: product.productType || product.product_type || '',
      product_size: product.productSize || product.product_size || '',
      price: Number(product.price || 0),
      stock: Number(product.stock || 0),
      status: product.status || 'Available',
      is_offer: Boolean(isOffer || product.isOffer || product.is_offer),
      is_active: product.isActive ?? product.is_active ?? true
    };

    if (uploaded?.url !== undefined) db['image_url'] = uploaded.url;
    if (uploaded?.path !== undefined) db['image_path'] = uploaded.path;
    return db;
  }
}
