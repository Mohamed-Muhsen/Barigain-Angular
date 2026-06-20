import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgForm } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';

import { AuthService } from '../../../core/auth/auth.service';
import { OffersService } from './offers.service';
import { AlertDialogComponent } from '../../../pages/shared/components/alert-dialog/alert-dialog.component';
import { ConfirmDialogComponent } from '../../../pages/shared/components/dialogs/confirm-dialog/confirm-dialog.component';

type ProductStatus = 'Available' | 'OutOfStock' | 'Soon';

@Component({
  selector: 'app-offers',
  templateUrl: './offers.component.html',
  styleUrls: ['./offers.component.css'],
})
export class OffersComponent implements OnInit {
  isSidebarClosed = false;

  products: any[] = [];
  filteredProducts: any[] = [];

  isLoading = false;
  isSaving = false;

  isAddModalOpen = false;
  isEditModalOpen = false;

  newProduct: any = this.createEmptyOffer();
  selectedProduct: any = null;
  viewProduct: any = null;

  selectedFile: File | null = null;
  searchTerm = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private offersService: OffersService
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  get availableCount(): number {
    return this.products.filter((p) => p.status === 'Available').length;
  }

  get soonCount(): number {
    return this.products.filter((p) => p.status === 'Soon').length;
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

  loadProducts(): void {
    this.isLoading = true;

    this.offersService.getOffers().subscribe({
      next: (data) => {
        this.products = data || [];
        this.applyFilter();
        this.isLoading = false;
      },
      error: () => {
        this.products = [];
        this.filteredProducts = [];
        this.isLoading = false;

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error!',
            message: 'Error loading offers.',
            type: 'error',
          },
        });
      },
    });
  }

  openAddModal(): void {
    this.newProduct = this.createEmptyOffer();
    this.selectedFile = null;
    this.selectedProduct = null;
    this.viewProduct = null;
    this.isAddModalOpen = true;
  }

  closeAddModal(): void {
    if (this.isSaving) return;

    this.isAddModalOpen = false;
    this.selectedFile = null;
    this.newProduct = this.createEmptyOffer();
  }

  handleFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0] ? input.files[0] : null;

    this.selectedFile = file;
  }

  addProduct(form?: NgForm): void {
    if (this.isSaving) return;

    if (form?.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.isSaving = true;

    this.offersService
      .addProduct(this.normalizeOfferPayload(this.newProduct), this.selectedFile ?? undefined)
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.closeAddModal();
          this.loadProducts();

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Added!',
              message: 'The offer has been added successfully.',
              type: 'success',
            },
          });
        },
        error: () => {
          this.isSaving = false;

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'An error occurred while adding the offer.',
              type: 'error',
            },
          });
        },
      });
  }

  editProduct(product: any): void {
    this.selectedProduct = {
      ...product,
      isOffer: true,
    };

    this.viewProduct = null;
    this.selectedFile = null;
    this.isEditModalOpen = true;
  }

  updateProduct(form?: NgForm): void {
    if (this.isSaving || !this.selectedProduct) return;

    if (form?.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.isSaving = true;

    /**
     * لو selectedFile = null، الصورة القديمة هتفضل زي ما هي.
     */
    this.offersService
      .updateProduct(
        this.selectedProduct.id,
        this.normalizeOfferPayload(this.selectedProduct),
        this.selectedFile ?? undefined
      )
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.closeEditModal();
          this.loadProducts();

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Updated!',
              message: 'The offer has been updated successfully.',
              type: 'success',
            },
          });
        },
        error: () => {
          this.isSaving = false;

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'An error occurred while updating the offer.',
              type: 'error',
            },
          });
        },
      });
  }

  closeEditModal(): void {
    if (this.isSaving) return;

    this.isEditModalOpen = false;
    this.selectedProduct = null;
    this.selectedFile = null;
  }

  openProductModal(product: any): void {
    if (this.isAddModalOpen || this.isEditModalOpen) return;

    this.viewProduct = product;
  }

  closeProductModal(): void {
    this.viewProduct = null;
  }

  applyFilter(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredProducts = this.products.filter((product) => {
      const name = String(product?.name || '').toLowerCase();
      const description = String(product?.description || '').toLowerCase();
      const type = String(product?.productType || '').toLowerCase();
      const size = String(product?.productSize || '').toLowerCase();
      const status = String(product?.status || '').toLowerCase();

      return (
        !term ||
        name.includes(term) ||
        description.includes(term) ||
        type.includes(term) ||
        size.includes(term) ||
        status.includes(term)
      );
    });
  }

  confirmDeleteProduct(productId: number): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Are you sure?',
        message: 'Do you really want to delete this offer?',
        type: 'warning',
        confirmText: 'Yes, delete it!',
        cancelText: 'Cancel',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) return;

      this.offersService.deleteProduct(productId).subscribe({
        next: () => {
          this.loadProducts();

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Deleted!',
              message: 'The offer has been deleted successfully.',
              type: 'success',
            },
          });
        },
        error: () => {
          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'An error occurred while deleting the offer.',
              type: 'error',
            },
          });
        },
      });
    });
  }

  trackByProductId(_: number, product: any): number {
    return Number(product?.id || 0);
  }

  displayStatus(status?: ProductStatus): string {
    if (status === 'OutOfStock') return 'Out of stock';
    if (status === 'Soon') return 'Soon';
    return 'Available';
  }

  statusClass(status?: ProductStatus): string {
    if (status === 'OutOfStock') return 'out-of-stock';
    if (status === 'Soon') return 'coming-soon';
    return 'available';
  }

  private createEmptyOffer(): any {
    return {
      name: '',
      description: '',
      productType: '',
      productSize: '',
      price: 0,
      stock: 0,
      status: 'Available' as ProductStatus,
      isOffer: true,
      image: '',
      imagePath: '',
    };
  }

  private normalizeOfferPayload(product: any): any {
    return {
      ...product,
      name: String(product?.name || '').trim(),
      description: String(product?.description || '').trim(),
      productType: String(product?.productType || '').trim(),
      productSize: String(product?.productSize || '').trim(),
      price: Number(product?.price || 0),
      stock: Number(product?.stock || 0),
      status: product?.status || 'Available',
      isOffer: true,
      image: product?.image || '',
      imagePath: product?.imagePath || '',
    };
  }
}