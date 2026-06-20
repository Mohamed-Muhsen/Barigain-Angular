import { Component, Inject, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Title, Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { FooterModule } from '../footer/footer.module';
import { DOCUMENT } from '@angular/common';
import { Renderer2 } from '@angular/core';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [CommonModule, RouterLink, SharedModule, FooterModule],
  templateUrl: './privacy-policy.component.html',
  styleUrls: ['./privacy-policy.component.css']
})
export class PrivacyPolicyComponent {
  // ===== SEO constants =====
  readonly siteName = 'Barigain';
  readonly updatedOn = 'October 15, 2025';
  private readonly ORIGIN = 'https://www.barigain.com';
  private readonly PAGE_URL = `${this.ORIGIN}/privacy-policy`;
  private readonly OG_IMAGE = `${this.ORIGIN}/assets/images/banner.png`;

  structuredData = '';

  // state for FAQ accordion
  openedId: string | null = null;

  private title = inject(Title);
  private meta  = inject(Meta);

  constructor(
    @Inject(DOCUMENT) private doc: Document,
    private renderer: Renderer2
  ) {
    this.applyMeta();
    this.buildStructuredData();
  }

  // ===== Accordion logic =====
  toggle(id: string): void {
    this.openedId = this.openedId === id ? null : id;
  }

  isOpen(id: string): boolean {
    return this.openedId === id;
  }

  // ===== Meta / OG / Twitter / Canonical =====
  private setCanonical(href: string) {
    let link: HTMLLinkElement | null = this.doc.querySelector('link[rel="canonical"]');
    if (!link) {
      link = this.renderer.createElement('link');
      this.renderer.setAttribute(link, 'rel', 'canonical');
      this.renderer.appendChild(this.doc.head, link);
    }
    this.renderer.setAttribute(link, 'href', href);
  }

  private applyMeta() {
    this.title.setTitle(`Privacy Policy | ${this.siteName}`);
    this.meta.updateTag({
      name: 'description',
      content: `Read how ${this.siteName} collects, uses, and protects your data: accounts, orders, payments, analytics, cookies, ads, security, and user rights.`
    });
    this.meta.updateTag({ name: 'robots', content: 'index,follow' });

    // Open Graph
    this.meta.updateTag({ property: 'og:site_name', content: this.siteName });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: `Privacy Policy | ${this.siteName}` });
    this.meta.updateTag({ property: 'og:description', content: `Our privacy practices, data usage, retention, rights, and security at ${this.siteName}.` });
    this.meta.updateTag({ property: 'og:url', content: this.PAGE_URL });
    this.meta.updateTag({ property: 'og:image', content: this.OG_IMAGE });
    this.meta.updateTag({ property: 'og:image:alt', content: 'Privacy policy banner' });

    // Twitter
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: `Privacy Policy | ${this.siteName}` });
    this.meta.updateTag({ name: 'twitter:description', content: `How ${this.siteName} handles your personal data and your privacy rights.` });
    this.meta.updateTag({ name: 'twitter:image', content: this.OG_IMAGE });

    // Canonical
    this.setCanonical(this.PAGE_URL);
  }

  // ===== JSON-LD (Organization / WebSite / Breadcrumb / WebPage) =====
  private buildStructuredData() {
    const organization = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: this.siteName,
      url: this.ORIGIN,
      logo: `${this.ORIGIN}/assets/images/logo.png`,
      sameAs: [
        'https://x.com/barigain2025',
        'https://www.facebook.com/people/Barigain/61578233467726/?mibextid=ZbWKwL'
      ],
      contactPoint: [{
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: 'info@barigain.com',
        telephone: '+201034604161',
        areaServed: 'EG',
        availableLanguage: ['en','ar']
      }]
    };

    const website = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: this.siteName,
      url: this.ORIGIN,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${this.ORIGIN}/product?search={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    };

    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: this.ORIGIN },
        { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: this.PAGE_URL }
      ]
    };

    const webpage = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: `Privacy Policy | ${this.siteName}`,
      url: this.PAGE_URL,
      isPartOf: this.ORIGIN,
      description: `Privacy practices, data use, retention, rights, and security at ${this.siteName}.`,
      primaryImageOfPage: this.OG_IMAGE
    };

    this.structuredData = JSON.stringify([organization, website, breadcrumb, webpage]);
  }
}
