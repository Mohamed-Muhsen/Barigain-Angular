import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';

import { NewsletterService } from './newsletter.service';
import { AlertDialogComponent } from '../../../pages/shared/components/alert-dialog/alert-dialog.component';
import { ConfirmDialogComponent } from '../../../pages/shared/components/dialogs/confirm-dialog/confirm-dialog.component';
import { AuthService } from '../../../core/auth/auth.service';

export interface NewsletterEmail {
  id: number;
  email: string;
}

@Component({
  selector: 'app-newsletter',
  templateUrl: './newsletter.component.html',
  styleUrls: ['./newsletter.component.css'],
})
export class NewsletterComponent implements OnInit, OnDestroy {
  isSidebarClosed = false;

  emails: NewsletterEmail[] = [];
  filteredEmails: NewsletterEmail[] = [];

  searchTerm = '';
  isLoading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private newsletterService: NewsletterService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.listenToEmails();
    this.refreshEmails();
  }

  get totalEmails(): number {
    return this.emails.length;
  }

  private listenToEmails(): void {
    this.newsletterService.emails$
      .pipe(takeUntil(this.destroy$))
      .subscribe((emails) => {
        this.emails = emails || [];
        this.applyFilter();
      });
  }

  refreshEmails(): void {
    this.isLoading = true;

    this.newsletterService.getAllEmails().subscribe({
      next: () => {
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;

        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error!',
            message: 'Error loading newsletter emails.',
            type: 'error',
          },
        });
      },
    });
  }

  applyFilter(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredEmails = this.emails.filter((item) => {
      const email = String(item.email || '').toLowerCase();
      const id = String(item.id || '');

      return !term || email.includes(term) || id.includes(term);
    });
  }

  deleteEmail(id: number): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Are you sure?',
        message: 'You will not be able to recover this email.',
        type: 'warning',
        confirmText: 'Yes, delete it!',
        cancelText: 'Cancel',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) return;

      this.newsletterService.deleteEmail(id).subscribe({
        next: () => {
          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Deleted!',
              message: 'The email has been deleted.',
              type: 'success',
            },
          });
        },
        error: () => {
          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'An error occurred while deleting this email.',
              type: 'error',
            },
          });
        },
      });
    });
  }

  copyToClipboard(email: string): void {
    navigator.clipboard
      .writeText(email)
      .then(() => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Copied!',
            message: `Email ${email} copied to clipboard.`,
            type: 'success',
            autoClose: 750,
          },
        });
      })
      .catch(() => {
        this.dialog.open(AlertDialogComponent, {
          data: {
            title: 'Error!',
            message: 'Failed to copy email.',
            type: 'error',
          },
        });
      });
  }

  trackByEmailId(_: number, email: NewsletterEmail): number {
    return email.id;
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

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}