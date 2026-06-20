import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Subject, takeUntil } from 'rxjs';

import { ContactUsService } from './contact-us.service';
import { AlertDialogComponent } from '../../../pages/shared/components/alert-dialog/alert-dialog.component';
import { ConfirmDialogComponent } from '../../../pages/shared/components/dialogs/confirm-dialog/confirm-dialog.component';
import { AuthService } from '../../../core/auth/auth.service';

export interface ContactMessage {
  id: number;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
  createdAt?: string;
}

@Component({
  selector: 'app-contact-us',
  templateUrl: './contact-us.component.html',
  styleUrls: ['./contact-us.component.css'],
})
export class ContactUsComponent implements OnInit, OnDestroy {
  contactUsList: ContactMessage[] = [];
  filteredContacts: ContactMessage[] = [];

  isModalOpen = false;
  selectedContact: ContactMessage | null = null;

  isSidebarClosed = false;
  isLoading = false;
  searchTerm = '';

  private destroy$ = new Subject<void>();

  constructor(
    private contactUsService: ContactUsService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.refreshContacts();
  }

  refreshContacts(): void {
    this.isLoading = true;

    this.contactUsService
      .getContactUs(true)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.contactUsList = data || [];
          this.applyFilter();
          this.isLoading = false;
        },
        error: () => {
          this.contactUsList = [];
          this.filteredContacts = [];
          this.isLoading = false;

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Error!',
              message: 'Error loading contact messages.',
              type: 'error',
            },
          });
        },
      });
  }

  applyFilter(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredContacts = this.contactUsList.filter((contact) => {
      const fullName = `${contact.firstName || ''} ${contact.lastName || ''}`.toLowerCase();
      const phone = String(contact.phone || '').toLowerCase();
      const email = String(contact.email || '').toLowerCase();
      const message = String(contact.message || '').toLowerCase();

      return (
        !term ||
        fullName.includes(term) ||
        phone.includes(term) ||
        email.includes(term) ||
        message.includes(term)
      );
    });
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

  openModal(contact: ContactMessage): void {
    this.selectedContact = contact;
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.selectedContact = null;
  }

  trackByContactId(_: number, contact: ContactMessage): number {
    return contact.id;
  }

  confirmDelete(event: MouseEvent, id: number): void {
    event.stopPropagation();

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Are you sure?',
        message: 'This message will be permanently deleted.',
        type: 'warning',
        confirmText: 'Yes, delete it!',
        cancelText: 'Cancel',
      },
      panelClass: 'custom-confirm-dialog',
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) return;

      this.contactUsService.deleteContact(id).subscribe({
        next: () => {
          this.contactUsList = this.contactUsList.filter((contact) => contact.id !== id);
          this.applyFilter();

          if (this.selectedContact?.id === id) {
            this.closeModal();
          }

          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Deleted!',
              message: 'The contact message has been deleted.',
              type: 'success',
            },
          });
        },
        error: (err) => {
          this.dialog.open(AlertDialogComponent, {
            data: {
              title: 'Delete failed',
              message: `(${err?.status || 'unknown'}): ${
                err?.message || 'Please try again.'
              }`,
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

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}