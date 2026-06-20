import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { HomeComponent } from './home.component';
import { SharedModule } from '../../shared/shared.module';
import { NewsModule } from '../news/news.module';
import { FooterModule } from '../footer/footer.module';

const routes: Routes = [{ path: '', component: HomeComponent }];

@NgModule({
  declarations: [HomeComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    FooterModule,
    SharedModule,
    NewsModule,
    RouterModule.forChild(routes),
  ],
})
export class HomeModule {}