// src/app/app-routing.module.ts

import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },

  {
    path: 'home',
    loadChildren: () =>
      import('./pages/home/home.module').then(m => m.HomeModule),
  },

  {
    path: 'product',
    loadChildren: () =>
      import('./pages/product/product.module').then(m => m.ProductModule),
  },

  {
    path: 'offers',
    loadChildren: () =>
      import('./pages/offers/offers.module').then(m => m.OffersModule),
  },

  {
    path: 'cart',
    loadChildren: () =>
      import('./pages/cart/cart.module').then(m => m.CartModule),
  },

  {
    path: 'contact',
    loadChildren: () =>
      import('./pages/contact/contact.module').then(m => m.ContactModule),
  },

  {
    path: 'career',
    loadChildren: () =>
      import('./pages/career/career.module').then(m => m.CareerModule),
  },

  {
    path: 'auth',
    loadChildren: () =>
      import('./pages/auth/auth.module').then(m => m.AuthModule),
  },

  {
    path: 'dashboard/promo-codes',
    canMatch: [AdminGuard],
    loadComponent: () =>
      import('./pages/dashboard/promo-code/promo-codes.component')
        .then(m => m.PromoCodesComponent),
  },

  {
    path: 'dashboard',
    canMatch: [AdminGuard],
    loadChildren: () =>
      import('./pages/dashboard/dashboard.module').then(m => m.DashboardModule),
  },

  {
    path: 'privacy-policy',
    title: 'Privacy Policy | barigain',
    loadComponent: () =>
      import('./pages/privacy-policy/privacy-policy.component')
        .then(m => m.PrivacyPolicyComponent),
  },

  {
    path: 'shipping-returns',
    title: 'Shipping & Returns | barigain',
    loadComponent: () =>
      import('./pages/shipping-returns/shipping-returns.component')
        .then(m => m.ShippingReturnsComponent),
  },

  {
    path: 'terms-of-service',
    title: 'Terms of Service | barigain',
    loadComponent: () =>
      import('./pages/terms-of-service/terms-of-service.component')
        .then(m => m.TermsOfServiceComponent),
  },

  {
    path: 'cookies',
    title: 'Cookies | barigain',
    loadComponent: () =>
      import('./pages/cookies/cookies.component')
        .then(m => m.CookiesComponent),
  },

  {
    path: 'faqs',
    title: 'FAQs | barigain',
    loadComponent: () =>
      import('./pages/faqs/faqs.component')
        .then(m => m.FAQsComponent),
  },

  {
    path: '**',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      anchorScrolling: 'enabled',
      scrollPositionRestoration: 'enabled',
      scrollOffset: [0, 64],
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}