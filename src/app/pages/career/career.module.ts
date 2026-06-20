import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { CareerRoutingModule } from './career-routing.module';
import { CareerComponent } from './career.component';
import { SharedModule } from '../../shared/shared.module';
import { FooterModule } from '../footer/footer.module';

@NgModule({
  declarations: [CareerComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    SharedModule,
    FooterModule,
    CareerRoutingModule,
  ],
})
export class CareerModule {}