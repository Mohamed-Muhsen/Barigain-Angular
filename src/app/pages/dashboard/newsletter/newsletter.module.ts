import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';

import { NewsletterRoutingModule } from './newsletter-routing.module';
import { NewsletterComponent } from './newsletter.component';
import { SharedModule } from '../../../shared/shared.module';

@NgModule({
  declarations: [NewsletterComponent],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    SharedModule,
    NewsletterRoutingModule,
  ],
})
export class NewsletterModule {}