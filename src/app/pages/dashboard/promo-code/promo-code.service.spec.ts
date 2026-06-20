import { TestBed } from '@angular/core/testing';

import { PromoCodeService } from '../promoCode/promo-code.service';

describe('PromoCodeService', () => {
  let service: PromoCodeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PromoCodeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
