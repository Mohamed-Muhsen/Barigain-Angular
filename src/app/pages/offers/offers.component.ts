import { Component, HostListener, OnInit } from '@angular/core';
import { CartService } from '../cart/cart.service';
import { OffersService } from './offers.service';
import { Product } from '../product/product.model';
import Swal from 'sweetalert2';

type PriceSort = 'low' | 'high' | null;
type ProductStatus = NonNullable<Product['status']>;

interface Filters {
  type: string[];
  size: string[];
  availability: ProductStatus[];
}

@Component({
  selector: 'app-offers',
  templateUrl: './offers.component.html',
  styleUrls: ['./offers.component.css'],
})
export class OffersComponent implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];

  searchTerm = '';

  filters: Filters = {
    type: [],
    size: [],
    availability: [],
  };

  priceSort: PriceSort = null;

  allTypes: string[] = [];
  allSizes: string[] = [];
  allAvailability: ProductStatus[] = [];

  selectedProduct: Product | null = null;

  isFilterOpen = false;

  constructor(
    private offersService: OffersService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.getProducts();
  }

  getProducts(): void {
    this.offersService.getAllProducts().subscribe({
      next: (response) => {
        this.products = response || [];
        this.extractUniqueFilters();
        this.applyFilters();
      },
      error: () => {
        this.products = [];
        this.filteredProducts = [];

        Swal.fire({
          title: 'Failed to load offers',
          text: 'Please try again later.',
          icon: 'error',
          confirmButtonColor: '#0784c9',
        });
      },
    });
  }

  trackByProductId(_: number, product: Product): number {
    return product.id;
  }

  isBlocked(product: Product): boolean {
    return product?.status === 'Soon' || product?.status === 'OutOfStock';
  }

  getOfferPrice(product: Product): number {
    return Number(product.stock || product.price || 0);
  }

  displayStatus(status?: Product['status']): string {
    if (status === 'OutOfStock') return 'Out of stock';
    if (status === 'Soon') return 'Soon';
    return 'Available';
  }

  addToCart(product: Product): void {
    if (this.isBlocked(product)) {
      Swal.fire({
        title: 'Unavailable',
        text: 'This product is not available right now.',
        icon: 'info',
        confirmButtonText: 'OK',
        confirmButtonColor: '#0784c9',
      });

      return;
    }

    this.cartService.addItem(product.id, 1).subscribe({
      next: () => {
        Swal.fire({
          title: 'Added to cart',
          text: 'The offer was added to your cart.',
          icon: 'success',
          confirmButtonText: 'OK',
          confirmButtonColor: '#0784c9',
          background: '#f0faff',
          color: '#063b6f',
        });
      },
      error: () => {
        Swal.fire({
          title: 'Failed to add',
          text: 'Could not add the offer.',
          icon: 'error',
          confirmButtonText: 'OK',
          confirmButtonColor: '#d33',
          background: '#fff4f4',
        });
      },
    });
  }

  extractUniqueFilters(): void {
    const types = new Set<string>();
    const sizes = new Set<string>();
    const availability = new Set<ProductStatus>();

    this.products.forEach((product) => {
      if (product.productType) types.add(product.productType);
      if (product.productSize) sizes.add(product.productSize);
      if (product.status) availability.add(product.status);
    });

    this.allTypes = Array.from(types);
    this.allSizes = Array.from(sizes);
    this.allAvailability = Array.from(availability);
  }

  openModal(product: Product): void {
    this.selectedProduct = product;
  }

  closeModal(): void {
    this.selectedProduct = null;
  }

  toggleFilter(category: keyof Filters, value: string): void {
    const list = this.filters[category] as string[];
    const index = list.indexOf(value);

    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.push(value);
    }

    this.applyFilters();
  }

  isFilterSelected(category: keyof Filters, value: string): boolean {
    return (this.filters[category] as string[]).includes(value);
  }

  setPriceSort(order: Exclude<PriceSort, null>): void {
    this.priceSort = this.priceSort === order ? null : order;
    this.applyFilters();
  }

  resetFilters(): void {
    this.searchTerm = '';

    this.filters = {
      type: [],
      size: [],
      availability: [],
    };

    this.priceSort = null;
    this.applyFilters();
  }

  private statusRank(status?: Product['status']): number {
    if (status === 'Available') return 0;
    if (status === 'Soon') return 1;
    return 2;
  }

  applyFilters(): void {
    const term = this.searchTerm?.trim().toLowerCase() || '';

    let temp = this.products.filter((product) => {
      const matchType =
        this.filters.type.length === 0 ||
        this.filters.type.includes(product.productType || '');

      const matchSize =
        this.filters.size.length === 0 ||
        this.filters.size.includes(product.productSize || '');

      const matchAvailability =
        this.filters.availability.length === 0 ||
        this.filters.availability.includes(product.status as ProductStatus);

      const matchSearch =
        !term ||
        (product.name || '').toLowerCase().includes(term) ||
        (product.description || '').toLowerCase().includes(term);

      return matchType && matchSize && matchAvailability && matchSearch;
    });

    temp.sort((a, b) => {
      const byStatus = this.statusRank(a.status) - this.statusRank(b.status);

      if (byStatus !== 0) return byStatus;

      if (this.priceSort === 'low') {
        return this.getOfferPrice(a) - this.getOfferPrice(b);
      }

      if (this.priceSort === 'high') {
        return this.getOfferPrice(b) - this.getOfferPrice(a);
      }

      return 0;
    });

    this.filteredProducts = temp;
  }

  toggleFilterPanel(state?: boolean): void {
    this.isFilterOpen = state !== undefined ? state : !this.isFilterOpen;
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.selectedProduct) {
      this.selectedProduct = null;
    }

    if (this.isFilterOpen) {
      this.isFilterOpen = false;
    }
  }
}