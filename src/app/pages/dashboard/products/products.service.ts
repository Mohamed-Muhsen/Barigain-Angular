import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ProductService } from '../../product/product.service';

@Injectable({ providedIn: 'root' })
export class ProductsService {
  constructor(private productService: ProductService) {}

  getAllProducts(): Observable<any[]> {
    return this.productService.getAllProducts();
  }

  addProduct(product: any, file?: File): Observable<any> {
    return this.productService.addProduct(product, file, false);
  }

  updateProduct(id: number, product: any, file?: File): Observable<any> {
    /**
     * لو file undefined، المنتج هيتحدث بدون رفع صورة جديدة.
     * ProductService بيحافظ على image الحالية الموجودة في product.image.
     */
    return this.productService.updateProduct(id, product, file, false);
  }

  deleteProduct(id: number): Observable<void> {
    return this.productService.deleteProduct(id);
  }
}