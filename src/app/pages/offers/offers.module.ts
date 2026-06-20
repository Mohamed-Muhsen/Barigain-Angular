import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { OffersComponent } from './offers.component';
import { OffersRoutingModule } from './offers-routing.module';
import { SharedModule } from '../../shared/shared.module';
import { FooterModule } from '../footer/footer.module';

@NgModule({
  declarations: [OffersComponent],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    FooterModule,
    OffersRoutingModule,
  ],
})
export class OffersModule {}