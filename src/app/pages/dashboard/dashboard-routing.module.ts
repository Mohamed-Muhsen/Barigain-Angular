import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminGuard } from '../../core/auth/auth.guard'; 
const routes: Routes = [
  {
    path: '',
    children: [
      {
        path: 'products',
        loadChildren: () =>
          import('./products/products.module').then((m) => m.ProductsModule),
      },

      

      {
        path: 'contact-us',
        loadChildren: () =>
          import('./contact-us/contact-us.module').then((m) => m.ContactUsModule),
      },
      {
        path: 'offers',
        loadChildren: () =>
          import('./offers/offers.module').then((m) => m.OffersModule),
      },
      {
        path: 'orders',
        loadChildren: () =>
          import('./orders/orders.module').then((m) => m.OrdersModule),
      },
      {
        path: '',
        redirectTo: 'products',
        pathMatch: 'full',
      },
    ],
  },
  { path: 'newsletter',
     loadChildren: () => 
      import('./newsletter/newsletter.module').then(m => m.NewsletterModule) },
  { path: 'career', loadChildren: () => import('./career/career.module').then(m => m.CareerModule) },
  {
    path: 'promo-codes',
    loadChildren: () =>
      import('./promo-code/promo-code.module').then(m => m.PromoCodesModule),
  },];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule {}
