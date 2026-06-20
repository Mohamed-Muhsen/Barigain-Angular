import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AlertDialogComponent } from '../components/alert-dialog/alert-dialog.component';
import { ConfirmDialogComponent } from '../components/dialogs/confirm-dialog/confirm-dialog.component';

@Injectable({
  providedIn: 'root'
})
export class DialogService {
  constructor(private dialog: MatDialog) {}

  openAlertDialog(options: {
    title: string,
    message: string,
    type?: 'success' | 'error' | 'info' | 'warning'
  }) {
    return this.dialog.open(AlertDialogComponent, {
      data: {
        title: options.title,
        message: options.message,
        type: options.type || 'info'
      },
      panelClass: 'custom-dialog-panel'
    }).afterClosed();
  }

  openConfirmDialog(options: {
    title: string,
    message: string,
    confirmText?: string,
    cancelText?: string
  }) {
    return this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel'
      },
      panelClass: 'custom-dialog-panel'
    }).afterClosed();
  }


}
