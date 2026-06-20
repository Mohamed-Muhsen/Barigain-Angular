import { Component, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { AuthService } from '../../../core/auth/auth.service';
import { PromoCodesService, PromoCode } from './promo-code.service';
import { ConfirmDialogComponent } from '../../shared/components/dialogs/confirm-dialog/confirm-dialog.component';
import { AlertDialogComponent } from '../../shared/components/alert-dialog/alert-dialog.component';

@Component({
  selector: 'app-promo-codes',
  templateUrl: './promo-codes.component.html',
  styleUrls: ['./promo-codes.component.css'],
})
export class PromoCodesComponent implements OnInit {
  isSidebarClosed = false;

  codes: PromoCode[] = [];
  filtered: PromoCode[] = [];

  searchTerm = '';
  isLoading = false;
  isSaving = false;

  isAddModalOpen = false;
  isEditModalOpen = false;

  newCode = {
    code: '',
    discountAmount: 0,
  };

  selectedCode: PromoCode | null = null;

  constructor(
    private auth: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private promoSvc: PromoCodesService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  get activeCount(): number {
    return this.codes.filter((code) => code.isActive).length;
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
    this.auth.logout();
    this.router.navigate(['/']);
  }

  load(): void {
    this.isLoading = true;

    this.promoSvc.getAll().subscribe({
      next: (data) => {
        this.codes = data ?? [];
        this.applyFilter();
        this.isLoading = false;
      },
      error: () => {
        this.codes = [];
        this.filtered = [];
        this.isLoading = false;

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error',
            message: 'Failed to load promo codes.',
            type: 'error',
          },
        });
      },
    });
  }

  applyFilter(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filtered = this.codes.filter((c) => {
      const code = String(c.code || '').toLowerCase();
      const amount = String(c.discountAmount || '').toLowerCase();
      const type = String(c.discountType || '').toLowerCase();
      const status = c.isActive ? 'active' : 'inactive';

      return (
        !term ||
        code.includes(term) ||
        amount.includes(term) ||
        type.includes(term) ||
        status.includes(term)
      );
    });
  }

  openAddModal(): void {
    this.newCode = {
      code: '',
      discountAmount: 0,
    };

    this.isAddModalOpen = true;
  }

  closeAddModal(): void {
    if (this.isSaving) return;

    this.isAddModalOpen = false;
    this.newCode = {
      code: '',
      discountAmount: 0,
    };
  }

  addPromoCode(form?: NgForm): void {
    if (this.isSaving) return;

    if (form?.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const payload = {
      code: this.cleanCode(this.newCode.code),
      discountAmount: Number(this.newCode.discountAmount || 0),
      isActive: true,
    };

    if (!payload.code || payload.discountAmount <= 0) {
      this.dialog.open(AlertDialogComponent, {
        data: {
          title: 'Invalid Data',
          message: 'Please enter a valid code and discount amount.',
          type: 'error',
        },
      });
      return;
    }

    this.isSaving = true;

    this.promoSvc.add(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.closeAddModal();
        this.load();

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Success',
            message: 'Promo code added successfully.',
            type: 'success',
          },
        });
      },
      error: () => {
        this.isSaving = false;

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error',
            message: 'Failed to add promo code. Code may already exist.',
            type: 'error',
          },
        });
      },
    });
  }

  editCode(row: PromoCode): void {
    this.selectedCode = { ...row };
    this.isEditModalOpen = true;
  }

  closeEditModal(): void {
    if (this.isSaving) return;

    this.isEditModalOpen = false;
    this.selectedCode = null;
  }

  updatePromoCode(form?: NgForm): void {
    if (this.isSaving || !this.selectedCode) return;

    if (form?.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const payload = {
      code: this.cleanCode(this.selectedCode.code),
      discountAmount: Number(this.selectedCode.discountAmount || 0),
      isActive: Boolean(this.selectedCode.isActive),
    };

    if (!payload.code || payload.discountAmount <= 0) {
      this.dialog.open(AlertDialogComponent, {
        data: {
          title: 'Invalid Data',
          message: 'Please enter a valid code and discount amount.',
          type: 'error',
        },
      });
      return;
    }

    this.isSaving = true;

    this.promoSvc.update(this.selectedCode.id, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.closeEditModal();
        this.load();

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Updated',
            message: 'Promo code updated successfully.',
            type: 'success',
          },
        });
      },
      error: () => {
        this.isSaving = false;

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error',
            message: 'Failed to update promo code.',
            type: 'error',
          },
        });
      },
    });
  }

  confirmDelete(id: number): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Are you sure?',
        message: 'Do you really want to delete this promo code?',
        type: 'warning',
        confirmText: 'Yes, delete it!',
        cancelText: 'Cancel',
      },
    });

    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;

      this.promoSvc.delete(id).subscribe({
        next: () => {
          this.load();

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Deleted',
              message: 'Promo code deleted successfully.',
              type: 'success',
            },
          });
        },
        error: () => {
          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error',
              message: 'Failed to delete promo code.',
              type: 'error',
            },
          });
        },
      });
    });
  }

  copyToClipboard(code: string): void {
    navigator.clipboard
      .writeText(code)
      .then(() => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Copied',
            message: `Promo code ${code} copied.`,
            type: 'success',
            autoClose: 750,
          },
        });
      })
      .catch(() => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error',
            message: 'Failed to copy promo code.',
            type: 'error',
          },
        });
      });
  }

  displayDiscountType(type?: string): string {
    if (type === 'percentage') return 'Percentage';
    return 'Fixed Amount';
  }

  trackByPromoId(_: number, code: PromoCode): number {
    return code.id;
  }

  private cleanCode(value: string): string {
    return String(value || '').trim().toUpperCase();
  }
}