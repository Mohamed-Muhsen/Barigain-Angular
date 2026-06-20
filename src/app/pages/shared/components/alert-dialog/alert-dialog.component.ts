import { Component, Inject, ViewEncapsulation } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-alert-dialog',
  templateUrl: './alert-dialog.component.html',
  styleUrls: ['./alert-dialog.component.css'],
  encapsulation: ViewEncapsulation.None // مهم علشان نقدر نخصص الـ overlay/backdrop
})
export class AlertDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<AlertDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      title: string;
      message: string;
      type?: 'success' | 'error' | 'info' | 'warning';
    }
  ) {}

  closeDialog(): void {
    this.dialogRef.close();
  }

  get iconSvg(): string {
    switch (this.data.type) {
      case 'success': return 'check-circle';
      case 'error':   return 'x-circle';
      case 'warning': return 'exclamation-circle';
      default:        return 'information-circle';
    }
  }

  get iconColor(): string {
    switch (this.data.type) {
      case 'success': return '#22c55e'; // أخضر أنعم
      case 'error':   return '#ef4444'; // أحمر هادي
      case 'warning': return '#f59e0b'; // أورانج
      default:        return '#3b82f6'; // أزرق
    }
  }
}
