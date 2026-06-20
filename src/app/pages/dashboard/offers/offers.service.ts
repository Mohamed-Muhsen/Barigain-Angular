import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ProductService } from '../../product/product.service';

@Injectable({ providedIn: 'root' })
export class OffersService {
  constructor(private productService: ProductService) {}

  getOffers(): Observable<any[]> {
    return this.productService.getOffers();
  }

  addProduct(product: any, file?: File): Observable<any> {
    return this.productService.addProduct(
      {
        ...product,
        isOffer: true,
      },
      file,
      true
    );
  }

  updateProduct(id: number, product: any, file?: File): Observable<any> {
    /**
     * لو file undefined، الصورة القديمة هتفضل كما هي.
     */
    return this.productService.updateProduct(
      id,
      {
        ...product,
        isOffer: true,
      },
      file,
      true
    );
  }

  deleteProduct(id: number): Observable<void> {
    return this.productService.deleteProduct(id);
  }
}