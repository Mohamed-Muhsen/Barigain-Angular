import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { HttpClientModule } from '@angular/common/http';
import { SharedModule } from './shared/shared.module';
import { ReactiveFormsModule } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { OffersModule } from './pages/offers/offers.module';
import { NewsModule } from './pages/news/news.module';
import { FooterModule } from './pages/footer/footer.module';

@NgModule({
  providers: [
    provideAnimationsAsync()
  ],
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    SharedModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forRoot(routes),
    OffersModule,
    NewsModule,
    FooterModule,
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
