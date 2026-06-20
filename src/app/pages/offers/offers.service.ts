import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Product } from '../product/product.model';
import { ProductService } from '../product/product.service';

@Injectable({ providedIn: 'root' })
export class OffersService {
  constructor(private products: ProductService) {}

  getAllProducts(): Observable<Product[]> {
    return this.products.getOffers();
  }
}