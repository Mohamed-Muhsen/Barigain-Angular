import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, forkJoin, of, Subject, takeUntil } from 'rxjs';
import * as XLSX from 'xlsx';

import { OrdersService, Order, OrderItem, PromoCode } from './orders.service';
import { AuthService } from '../../../core/auth/auth.service';

interface Product {
  id: number;
  name: string;
  productSize: string;
  productType: string;
  price: number;
}

interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

type DatePreset = 'all' | 'today' | '7d' | '30d';

@Component({
  selector: 'app-orders',
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.css'],
})
export class OrdersComponent implements OnInit, OnDestroy {
  readonly deliveryFee = 100;

  isSidebarClosed = false;

  userName: string | null = null;

  orders: Order[] = [];
  filteredOrders: Order[] = [];
  products: Product[] = [];

  promoCodes: PromoCode[] = [];
  promoCodeOptions: FilterOption[] = [];
  customerNameOptions: FilterOption[] = [];

  isLoading = false;
  isExporting = false;

  searchTerm = '';

  filters = {
    customerName: '',
    promoCode: 'all',
    dateFrom: '',
    dateTo: '',
  };

  selectedDatePreset: DatePreset = 'all';

  private autoRefreshId: ReturnType<typeof setInterval> | null = null;
  private readonly autoRefreshMs = 30000;

  selectedOrder: Order | null = null;
  selectedOrderNumber = 0;

  private destroy$ = new Subject<void>();

  constructor(
    private ordersService: OrdersService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.userName = this.authService.userName;
    this.refreshOrders();

    this.autoRefreshId = setInterval(() => {
      this.refreshOrdersSilently();
    }, this.autoRefreshMs);
  }

  get totalRevenue(): number {
    return this.filteredOrders.reduce(
      (sum, order) => sum + this.getOrderTotalWithDelivery(order),
      0
    );
  }

  get totalDiscount(): number {
    return this.filteredOrders.reduce(
      (sum, order) => sum + Number(order.discountAmount || 0),
      0
    );
  }

  get activeFiltersCount(): number {
    let count = 0;

    if (this.searchTerm.trim()) count++;
    if (this.filters.customerName) count++;
    if (this.filters.promoCode !== 'all') count++;
    if (this.filters.dateFrom) count++;
    if (this.filters.dateTo) count++;

    return count;
  }

  private refreshOrdersSilently(): void {
    this.loadProductsAndOrders(false);
  }

  refreshOrders(): void {
    this.loadProductsAndOrders(true);
  }

  private loadProductsAndOrders(showLoader = true): void {
    if (showLoader) {
      this.isLoading = true;
    }

    forkJoin({
      products: this.ordersService.getAllProducts().pipe(catchError(() => of([]))),
      promoCodes: this.ordersService.getAllPromoCodes().pipe(catchError(() => of([]))),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ products, promoCodes }) => {
          this.products = products || [];
          this.promoCodes = promoCodes || [];
          this.loadOrders(showLoader);
        },
        error: () => {
          this.products = [];
          this.promoCodes = [];
          this.loadOrders(showLoader);
        },
      });
  }

  private loadOrders(showLoader = true): void {
    this.ordersService
      .getAllOrders()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (orders) => {
          this.orders = (orders || []).map((order) => ({
            ...order,
            orderItems: (order.orderItems || []).map((item) =>
              this.mergeProductPrice(item)
            ),
          }));

          this.buildFilterOptions();
          this.applyFilter();

          if (this.selectedOrder) {
            const updatedSelectedOrder = this.orders.find(
              (order) => order.id === this.selectedOrder?.id
            );

            if (updatedSelectedOrder) {
              this.selectedOrder = updatedSelectedOrder;
            }
          }

          this.isLoading = false;
        },
        error: () => {
          if (showLoader) {
            this.orders = [];
            this.filteredOrders = [];
          }

          this.isLoading = false;
        },
      });
  }

  private mergeProductPrice(item: OrderItem): OrderItem {
    const productInfo = this.products.find(
      (product) => product.id === item.productId
    );

    return {
      ...item,
      product: {
        ...item.product,
        price: productInfo
          ? Number(productInfo.price || 0)
          : Number(item.product?.price || item.unitPrice || 0),
      },
    };
  }

  private buildFilterOptions(): void {
    const nameCounts = new Map<string, number>();
    const promoCounts = new Map<string, number>();

    this.orders.forEach((order) => {
      const name = (order.name || '').trim();
      const promo = (order.promoCode || '').trim();

      if (name) {
        nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
      }

      if (promo) {
        const normalizedPromo = this.normalize(promo);
        promoCounts.set(normalizedPromo, (promoCounts.get(normalizedPromo) || 0) + 1);
      }
    });

    this.customerNameOptions = Array.from(nameCounts.entries())
      .map(([name, count]) => ({
        label: name,
        value: name,
        count,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));

    const promoMap = new Map<string, FilterOption>();

    this.promoCodes.forEach((promo) => {
      const code = (promo.code || '').trim();
      if (!code) return;

      const normalizedCode = this.normalize(code);

      promoMap.set(normalizedCode, {
        label: code,
        value: code,
        count: promoCounts.get(normalizedCode) || 0,
      });
    });

    promoCounts.forEach((count, normalizedCode) => {
      if (!promoMap.has(normalizedCode)) {
        promoMap.set(normalizedCode, {
          label: normalizedCode.toUpperCase(),
          value: normalizedCode,
          count,
        });
      }
    });

    this.promoCodeOptions = Array.from(promoMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );
  }

  applyFilter(): void {
    const term = this.normalize(this.searchTerm);
    const customerName = this.normalize(this.filters.customerName);
    const selectedPromo = this.normalize(this.filters.promoCode);

    const dateFrom = this.filters.dateFrom
      ? this.getStartOfDay(this.filters.dateFrom)
      : null;

    const dateTo = this.filters.dateTo
      ? this.getEndOfDay(this.filters.dateTo)
      : null;

    this.filteredOrders = this.orders.filter((order) => {
      const id = this.normalize(order.id);
      const orderNumber = this.normalize(order.orderNumber);
      const name = this.normalize(order.name);
      const email = this.normalize(order.email);
      const phone1 = this.normalize(order.phone1);
      const phone2 = this.normalize(order.phone2);
      const address = this.normalize(order.address);
      const city = this.normalize(order.city);
      const country = this.normalize(order.country);
      const promoCode = this.normalize(order.promoCode);
      const status = this.normalize(order.status);

      const orderCreatedAt = order.createdAt
        ? new Date(order.createdAt).getTime()
        : 0;

      const productsText = this.normalize(
        (order.orderItems || [])
          .map((item) => {
            return [
              item.product?.name,
              item.product?.productSize,
              item.product?.productType,
              item.quantity,
            ].join(' ');
          })
          .join(' ')
      );

      const matchesSearch =
        !term ||
        id.includes(term) ||
        orderNumber.includes(term) ||
        name.includes(term) ||
        email.includes(term) ||
        phone1.includes(term) ||
        phone2.includes(term) ||
        address.includes(term) ||
        city.includes(term) ||
        country.includes(term) ||
        status.includes(term) ||
        promoCode.includes(term) ||
        productsText.includes(term);

      const matchesName = !customerName || name === customerName;

      const matchesPromo =
        selectedPromo === 'all' ||
        (selectedPromo === 'no-promo' && !promoCode) ||
        promoCode === selectedPromo;

      const matchesDateFrom = !dateFrom || orderCreatedAt >= dateFrom;
      const matchesDateTo = !dateTo || orderCreatedAt <= dateTo;

      return (
        matchesSearch &&
        matchesName &&
        matchesPromo &&
        matchesDateFrom &&
        matchesDateTo
      );
    });
  }

  setDatePreset(preset: DatePreset): void {
    this.selectedDatePreset = preset;

    const today = new Date();

    if (preset === 'all') {
      this.filters.dateFrom = '';
      this.filters.dateTo = '';
    }

    if (preset === 'today') {
      this.filters.dateFrom = this.toDateInputValue(today);
      this.filters.dateTo = this.toDateInputValue(today);
    }

    if (preset === '7d') {
      const start = this.addDays(today, -6);
      this.filters.dateFrom = this.toDateInputValue(start);
      this.filters.dateTo = this.toDateInputValue(today);
    }

    if (preset === '30d') {
      const start = this.addDays(today, -29);
      this.filters.dateFrom = this.toDateInputValue(start);
      this.filters.dateTo = this.toDateInputValue(today);
    }

    this.applyFilter();
  }

  onCustomDateChanged(): void {
    this.selectedDatePreset = 'all';
    this.applyFilter();
  }

  resetFilters(): void {
    this.searchTerm = '';

    this.filters = {
      customerName: '',
      promoCode: 'all',
      dateFrom: '',
      dateTo: '',
    };

    this.selectedDatePreset = 'all';
    this.applyFilter();
  }

  exportToExcel(): void {
    if (!this.filteredOrders.length || this.isExporting) return;

    this.isExporting = true;

    try {
      const rows = this.filteredOrders.map((order, index) => {
        const orderNo = order.orderNumber || index + 1;

        return {
          'Order No': orderNo,
          'Order ID': order.id,
          'Customer Name': order.name || '',
          Email: order.email || '',
          'Phone 1': order.phone1 || '',
          'Phone 2': order.phone2 || '',
          Address: order.address || '',
          City: order.city || '',
          Country: order.country || '',
          Date: order.createdAt ? new Date(order.createdAt).toLocaleString() : '',
          'Promo Code': order.promoCode || 'No promo',
          'Discount Amount': Number(order.discountAmount || 0),
          'Delivery Fee': this.deliveryFee,
          'Total Price': this.getOrderTotalWithDelivery(order),
          Status: this.displayStatus(order.status),
          'Items Count': order.orderItems?.length || 0,
          Products: this.getProductsExportText(order),
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);

      worksheet['!cols'] = [
        { wch: 12 },
        { wch: 38 },
        { wch: 24 },
        { wch: 28 },
        { wch: 16 },
        { wch: 16 },
        { wch: 34 },
        { wch: 16 },
        { wch: 16 },
        { wch: 22 },
        { wch: 16 },
        { wch: 16 },
        { wch: 16 },
        { wch: 14 },
        { wch: 12 },
        { wch: 55 },
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Orders');

      const fileDate = this.toDateInputValue(new Date());
      const fileName = `barigain-orders-${fileDate}.xlsx`;

      XLSX.writeFile(workbook, fileName, {
        compression: true,
      });
    } catch (error) {
      console.error('Export orders failed:', error);
      window.alert('Failed to export orders. Please try again.');
    } finally {
      this.isExporting = false;
    }
  }

  private getProductsExportText(order: Order): string {
    if (!order.orderItems?.length) return 'No items';

    return order.orderItems
      .map((item) => {
        const productName = item.product?.name || 'Product';
        const size = item.product?.productSize || '';
        const type = item.product?.productType || '';
        const quantity = Math.max(1, Number(item.quantity || 1));
        const price = Number(item.product?.price || item.unitPrice || 0);
        const total = price * quantity;

        return `${productName} ${size} ${type} | Qty: ${quantity} | Total: ${total} EGP`;
      })
      .join('\n');
  }

  openOrderModal(order: Order, index: number): void {
    this.selectedOrder = order;
    this.selectedOrderNumber = order.orderNumber || index + 1;
  }

  closeModal(): void {
    this.selectedOrder = null;
    this.selectedOrderNumber = 0;
  }

  getOrderTotalWithDelivery(order: Order): number {
    return Number(order.totalPrice || 0) + this.deliveryFee;
  }

  displayStatus(status?: string): string {
    if (!status) return 'New';

    const normalized = status.toLowerCase();

    if (normalized === 'pending') return 'Pending';
    if (normalized === 'completed') return 'Completed';
    if (normalized === 'cancelled' || normalized === 'canceled') return 'Cancelled';

    return status;
  }

  statusClass(status?: string): string {
    const normalized = String(status || '').toLowerCase();

    if (normalized === 'pending') return 'pending';
    if (normalized === 'completed') return 'completed';
    if (normalized === 'cancelled' || normalized === 'canceled') return 'cancelled';

    return 'default';
  }

  trackByOrderId(_: number, order: Order): string {
    return order.id;
  }

  trackByOrderItem(index: number, item: OrderItem): string {
    return `${item.productId}-${index}`;
  }

  trackByOption(_: number, option: FilterOption): string {
    return option.value;
  }

  toggleSidebar(): void {
    this.isSidebarClosed = !this.isSidebarClosed;
  }

  closeSidebarOnMobile(): void {
    if (window.innerWidth <= 1124) {
      this.isSidebarClosed = true;
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  private normalize(value: unknown): string {
    return String(value || '').trim().toLowerCase();
  }

  private getStartOfDay(dateValue: string): number {
    const date = new Date(`${dateValue}T00:00:00`);
    return date.getTime();
  }

  private getEndOfDay(dateValue: string): number {
    const date = new Date(`${dateValue}T23:59:59.999`);
    return date.getTime();
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private toDateInputValue(date: Date): string {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  }

  ngOnDestroy(): void {
    if (this.autoRefreshId) {
      clearInterval(this.autoRefreshId);
      this.autoRefreshId = null;
    }

    this.destroy$.next();
    this.destroy$.complete();
  }
}