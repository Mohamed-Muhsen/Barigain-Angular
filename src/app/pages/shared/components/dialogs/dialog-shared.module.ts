import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 

import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { AlertDialogComponent } from '../alert-dialog/alert-dialog.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { PasswordPromptDialogComponent } from './password-prompt-dialog/password-prompt-dialog.component';

@NgModule({
  declarations: [
    AlertDialogComponent,
    ConfirmDialogComponent,
    PasswordPromptDialogComponent
  ],
  imports: [
    CommonModule,
    FormsModule, 
    MatDialogModule,
    MatIconModule
  ],
  exports: [
    AlertDialogComponent,
    ConfirmDialogComponent,
    PasswordPromptDialogComponent,
    MatDialogModule,
    MatIconModule,
    FormsModule 
  ]
})
export class DialogSharedModule {}
