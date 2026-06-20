import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';

import { AuthService } from '../../../core/auth/auth.service';
import { CareersService, CareerApplication } from '../career/careers.service';
import { AlertDialogComponent } from '../../../pages/shared/components/alert-dialog/alert-dialog.component';
import { ConfirmDialogComponent } from '../../../pages/shared/components/dialogs/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-career',
  templateUrl: './career.component.html',
  styleUrls: ['./career.component.css'],
})
export class CareerComponent implements OnInit, OnDestroy {
  careers: CareerApplication[] = [];
  filteredCareers: CareerApplication[] = [];

  selectedCareer: CareerApplication | null = null;

  isSidebarClosed = false;
  isLoading = false;
  searchTerm = '';

  private destroy$ = new Subject<void>();

  constructor(
    private careersService: CareersService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.refreshCareers();
  }

  refreshCareers(): void {
    this.isLoading = true;

    this.careersService
      .getAllCareers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.careers = data || [];
          this.applyFilter();
          this.isLoading = false;
        },
        error: () => {
          this.careers = [];
          this.filteredCareers = [];
          this.isLoading = false;

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'Error loading career applications.',
              type: 'error',
            },
          });
        },
      });
  }

  applyFilter(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredCareers = this.careers.filter((career) => {
      const id = String(career.id || '').toLowerCase();
      const name = String(career.name || '').toLowerCase();
      const email = String(career.email || '').toLowerCase();
      const phone = String(career.phone || '').toLowerCase();
      const city = String(career.city || '').toLowerCase();
      const area = String(career.area || '').toLowerCase();

      return (
        !term ||
        id.includes(term) ||
        name.includes(term) ||
        email.includes(term) ||
        phone.includes(term) ||
        city.includes(term) ||
        area.includes(term)
      );
    });
  }

  openCareerModal(career: CareerApplication): void {
    this.selectedCareer = career;
  }

  closeCareerModal(): void {
    this.selectedCareer = null;
  }

  downloadPdf(career: CareerApplication): void {
    this.careersService.downloadPdf(career.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = this.createPdfFileName(career);
        link.click();

        URL.revokeObjectURL(url);
      },
      error: () => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'PDF Error!',
            message: 'PDF file not found or could not be downloaded.',
            type: 'error',
          },
        });
      },
    });
  }

  deleteCareer(event: MouseEvent, id: number): void {
    event.stopPropagation();

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Are you sure?',
        message: 'This career application will be permanently deleted.',
        type: 'warning',
        confirmText: 'Yes, delete it!',
        cancelText: 'Cancel',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) return;

      this.careersService.deleteCareer(id).subscribe({
        next: () => {
          this.careers = this.careers.filter((career) => career.id !== id);
          this.applyFilter();

          if (this.selectedCareer?.id === id) {
            this.closeCareerModal();
          }

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Deleted!',
              message: 'The career application has been deleted.',
              type: 'success',
            },
          });
        },
        error: () => {
          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'An error occurred while deleting the application.',
              type: 'error',
            },
          });
        },
      });
    });
  }

  copyToClipboard(event: MouseEvent, value: string, label: string): void {
    event.stopPropagation();

    navigator.clipboard
      .writeText(value || '')
      .then(() => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Copied!',
            message: `${label} copied to clipboard.`,
            type: 'success',
            autoClose: 750,
          },
        });
      })
      .catch(() => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error!',
            message: `Failed to copy ${label}.`,
            type: 'error',
          },
        });
      });
  }

  trackByCareerId(_: number, career: CareerApplication): number {
    return career.id;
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

  private createPdfFileName(career: CareerApplication): string {
    const safeName = String(career.name || 'career-cv')
      .trim()
      .replace(/[^\w\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return `${safeName || 'career-cv'}-${career.id}.pdf`;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}