import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';

import { PromoCodesRoutingModule } from '../promo-code/promo-code-routing.module';
import { PromoCodesComponent } from './promo-codes.component';

@NgModule({
  declarations: [PromoCodesComponent],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    PromoCodesRoutingModule,
  ],
})
export class PromoCodesModule {}