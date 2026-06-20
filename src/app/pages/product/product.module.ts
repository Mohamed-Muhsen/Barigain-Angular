import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { ProductComponent } from './product.component';
import { SharedModule } from '../../shared/shared.module';
import { FooterModule } from '../footer/footer.module';

const routes: Routes = [
  { path: '', component: ProductComponent },
];

@NgModule({
  declarations: [ProductComponent],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    FooterModule,
    RouterModule.forChild(routes),
  ],
})
export class ProductModule {}