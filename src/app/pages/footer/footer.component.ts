import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ViewportScroller, isPlatformBrowser } from '@angular/common';

interface FooterRouteLink {
  label: string;
  route: string;
}

interface SocialLink {
  label: string;
  icon: string;
  url: string;
}

interface PaymentBadge {
  label: string;
  className: string;
}

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css'],
})
export class FooterComponent {
  year = new Date().getFullYear();

  logoPath = 'assets/images/newlogo.png';

  quickLinks: FooterRouteLink[] = [
    { label: 'Home', route: '/home' },
    { label: 'Products', route: '/product' },
    { label: 'Offers', route: '/offers' },
    { label: 'Contact Us', route: '/contact' },
    { label: 'Career', route: '/career' },
  ];

  supportLinks: FooterRouteLink[] = [
  { label: 'FAQs', route: '/faqs' },
  { label: 'Shipping & Returns', route: '/shipping-returns' },
  { label: 'Privacy Policy', route: '/privacy-policy' },
  { label: 'Terms of Service', route: '/terms-of-service' },
  { label: 'Cookies', route: '/cookies' },
  ];


  socials: SocialLink[] = [
    {
      label: 'Facebook',
      icon: 'fab fa-facebook-f',
      url: 'https://www.facebook.com/profile.php?id=61578233467726&mibextid=ZbWKwL',
    },
    {
      label: 'Instagram',
      icon: 'fab fa-instagram',
      url: 'https://www.instagram.com/',
    },

    {
      label: 'WhatsApp',
      icon: 'fab fa-whatsapp',
      url: 'https://wa.me/201034604161',
    },
  ];

  contacts = {
    email: 'Karimgawad1982@gmail.com',
    phone: '+20 103 460 4161',
    phoneClean: '+201034604161',
    address: 'Alexandria, Egypt',
  };

  payments: PaymentBadge[] = [
    { label: 'Visa', className: 'visa' },
    { label: 'Mastercard', className: 'mastercard' },
    { label: 'PayPal', className: 'paypal' },
    { label: 'COD', className: 'cod' },
  ];

  constructor(
    private viewportScroller: ViewportScroller,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  scrollTop(): void {
    this.viewportScroller.scrollToPosition([0, 0]);

    if (!isPlatformBrowser(this.platformId)) return;

    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const scrollingElement =
        document.scrollingElement || document.documentElement;

      scrollingElement?.scrollTo?.({ top: 0, behavior: 'smooth' });

      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      const customScroller = document.querySelector(
        '.content, .main, .page, .page-scroll, .scroll-container'
      ) as HTMLElement | null;

      customScroller?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // Ignore scroll fallback errors.
    }
  }
}