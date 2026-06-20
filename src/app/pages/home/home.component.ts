import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { ProductService } from '../product/product.service';
import { Subject, fromEvent, firstValueFrom } from 'rxjs';
import { debounceTime, takeUntil } from 'rxjs/operators';

interface Product {
  id: number;
  name: string;
  price: number;
  productSize: string;
  image: string;
  status?: string;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  currentYear = new Date().getFullYear();

  logoPath = 'assets/images/newlogo.png';

  products: Product[] = [];
  pages: number[] = [];
  currentPage = 0;

  structuredData = '';

  private destroy$ = new Subject<void>();
  private typeTimer: ReturnType<typeof setTimeout> | null = null;
  private io?: IntersectionObserver;

  @ViewChild('track') track!: ElementRef<HTMLDivElement>;
  @ViewChild('part1') part1!: ElementRef<HTMLSpanElement>;
  @ViewChild('part2') part2!: ElementRef<HTMLSpanElement>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private meta: Meta,
    private title: Title,
    private cdr: ChangeDetectorRef
  ) {}

  get progressWidth(): number {
    if (!this.pages.length) return 0;
    return ((this.currentPage + 1) / this.pages.length) * 100;
  }

  trackById(index: number, item: Product) {
    return item.id ?? index;
  }

  private withBase(url: string) {
    return /^https?:\/\//i.test(url) ? url : url;
  }

  async ngOnInit() {
    this.setSeo();

    this.route.fragment.pipe(takeUntil(this.destroy$)).subscribe((fragment) => {
      if (!fragment) return;

      setTimeout(() => {
        document
          .getElementById(fragment)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    });

    await this.loadProducts();
    this.buildStructuredData();

    setTimeout(() => this.measure(), 0);
  }

  ngAfterViewInit() {
    this.initScrollAnimations();
    this.startColoredTypewriter();

    fromEvent(window, 'resize')
      .pipe(debounceTime(150), takeUntil(this.destroy$))
      .subscribe(() => this.measure());

    setTimeout(() => this.measure(), 0);

    this.waitForImagesToDecode().then(() => this.measure());
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();

    if (this.typeTimer) {
      clearTimeout(this.typeTimer);
      this.typeTimer = null;
    }

    this.io?.disconnect();
  }

  private setSeo() {
    this.title.setTitle('Barigain | Protein powder');

    this.meta.updateTag({
      name: 'description',
      content:
        'Barigain Protein powder: sugar-free, gluten-free, delicious flavors for your healthy lifestyle.',
    });

    this.meta.updateTag({ name: 'robots', content: 'index,follow' });

    this.meta.updateTag({
      property: 'og:title',
      content: 'Barigain | Protein powder',
    });

    this.meta.updateTag({
      property: 'og:description',
      content: 'Nutritious, delicious Protein powder to fuel your day.',
    });

    this.meta.updateTag({ property: 'og:type', content: 'website' });
  }

  private initScrollAnimations() {
    this.io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          (entry.target as HTMLElement).classList.add('visible');
          this.io?.unobserve(entry.target);
        });
      },
      { threshold: 0.18 }
    );

    document
      .querySelectorAll('.animate-on-scroll')
      .forEach((element) => this.io?.observe(element));
  }

  async loadProducts() {
    const key = 'hp_products_cache_v1';
    const tsKey = 'hp_products_cache_ts_v1';
    const ttl = 300000;

    try {
      const now = Date.now();
      const cached = sessionStorage.getItem(key);
      const ts = Number(sessionStorage.getItem(tsKey) || 0);

      if (cached && now - ts < ttl) {
        this.products = JSON.parse(cached) as Product[];
        this.cdr.markForCheck();

        this.refreshProductsSilently(key, tsKey).catch(() => {});
        return;
      }

      const list = await this.fetchProducts();

      this.products = list;
      sessionStorage.setItem(key, JSON.stringify(list));
      sessionStorage.setItem(tsKey, String(now));

      this.cdr.markForCheck();
    } catch {
      this.products = [];
      this.cdr.markForCheck();
    }
  }

  private async refreshProductsSilently(key: string, tsKey: string) {
    const list = await this.fetchProducts();

    sessionStorage.setItem(key, JSON.stringify(list));
    sessionStorage.setItem(tsKey, String(Date.now()));
  }

  private async fetchProducts(): Promise<Product[]> {
    const res = await firstValueFrom(this.productService.getAllProducts());

    return (res || []).slice(0, 8).map((p: any) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      productSize: p.productSize,
      image: this.withBase(p.image),
      status: p.status,
    })) as Product[];
  }

  private async waitForImagesToDecode() {
    const el = this.track?.nativeElement;
    if (!el) return;

    const imgs = Array.from(el.querySelectorAll('img'));

    await Promise.all(
      imgs.map((img) =>
        'decode' in img
          ? (img as HTMLImageElement).decode().catch(() => {})
          : Promise.resolve()
      )
    );
  }

  buildStructuredData() {
    const baseOrg = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Barigain',
      url: 'https://barigain.com',
      logo: this.logoPath,
    };

    const itemList = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: this.products.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Product',
          name: p.name,
          image: p.image,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'EGP',
            price: String(p.price),
            availability:
              (p.status || 'Available') === 'Available'
                ? 'https://schema.org/InStock'
                : p.status === 'OutOfStock'
                ? 'https://schema.org/OutOfStock'
                : 'https://schema.org/PreOrder',
          },
          additionalProperty: [
            {
              '@type': 'PropertyValue',
              name: 'Size',
              value: p.productSize,
            },
          ],
        },
      })),
    };

    this.structuredData = JSON.stringify([baseOrg, itemList]);
    this.cdr.markForCheck();
  }

  goToProductDetails(product: Product) {
    this.router.navigate(['/product'], {
      queryParams: { id: product.id },
    });
  }

  measure() {
    const el = this.track?.nativeElement;
    if (!el) return;

    const first = el.firstElementChild as HTMLElement;

    if (!first || !this.products.length) {
      this.pages = this.products.length ? [0] : [];
      this.currentPage = 0;
      this.cdr.markForCheck();
      return;
    }

    const itemW = first.getBoundingClientRect().width || 1;
    const viewW = el.clientWidth || 1;
    const perView = Math.max(1, Math.floor(viewW / itemW));
    const count = Math.max(1, Math.ceil(this.products.length / perView));

    this.pages = Array.from({ length: count });
    this.currentPage = Math.min(this.currentPage, count - 1);

    this.cdr.markForCheck();
  }

  onScroll() {
    const el = this.track?.nativeElement;
    if (!el) return;

    const view = el.clientWidth || 1;
    const nextPage = Math.round(el.scrollLeft / view);

    this.currentPage = Math.max(
      0,
      Math.min(nextPage, Math.max(this.pages.length - 1, 0))
    );

    this.cdr.markForCheck();
  }

  scrollTo(i: number) {
    const el = this.track?.nativeElement;
    if (!el || !this.pages.length) return;

    const view = el.clientWidth || 1;
    const idx = Math.max(0, Math.min(i, this.pages.length - 1));

    el.scrollTo({
      left: idx * view,
      behavior: 'smooth',
    });

    this.currentPage = idx;
    this.cdr.markForCheck();
  }

  next() {
    this.scrollTo(this.currentPage + 1);
  }

  prev() {
    this.scrollTo(this.currentPage - 1);
  }

  onCarouselKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.next();
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.prev();
    }
  }

  startColoredTypewriter() {
    const p1 = this.part1?.nativeElement;
    const p2 = this.part2?.nativeElement;

    if (!p1 || !p2) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const words = [{ part1: 'Bari', part2: 'gain' }];

    if (prefersReduced) {
      p1.textContent = words[0].part1;
      p2.textContent = words[0].part2;
      return;
    }

    p1.textContent = '';
    p2.textContent = '';

    let wordIndex = 0;
    let i1 = 0;
    let i2 = 0;
    let isDeleting = false;

    const step = () => {
      const { part1, part2 } = words[wordIndex];

      if (!isDeleting) {
        if (i1 < part1.length) {
          p1.textContent += part1.charAt(i1++);
        } else if (i2 < part2.length) {
          p2.textContent += part2.charAt(i2++);
        } else {
          isDeleting = true;
          this.typeTimer = setTimeout(step, 1300);
          return;
        }
      } else {
        if (i2 > 0) {
          p2.textContent = part2.substring(0, --i2);
        } else if (i1 > 0) {
          p1.textContent = part1.substring(0, --i1);
        } else {
          isDeleting = false;
          wordIndex = (wordIndex + 1) % words.length;
        }
      }

      this.typeTimer = setTimeout(step, isDeleting ? 50 : 120);
    };

    step();
  }
}