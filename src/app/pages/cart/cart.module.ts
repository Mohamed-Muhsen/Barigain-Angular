import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { CartComponent } from './cart.component';
import { SharedModule } from '../../shared/shared.module';
import { FooterModule } from '../footer/footer.module';

const routes: Routes = [
  { path: '', component: CartComponent },
];

@NgModule({
  declarations: [CartComponent],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    FooterModule,
    RouterModule.forChild(routes),
  ],
})
export class CartModule {}