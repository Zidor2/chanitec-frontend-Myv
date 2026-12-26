import { Quote } from '../models/Quote';
import { priceOfferService } from './price-offer-service';

describe('priceOfferService', () => {
  beforeEach(() => localStorage.clear());

  it('carries HBC from the quote into the price offer', () => {
    const quote = {
      id: 'quote-1',
      clientName: 'Client',
      siteName: 'Site',
      object: 'Offer',
      date: '2026-12-19',
      supplyDescription: '',
      totalSuppliesHT: 100,
      laborDescription: '',
      totalLaborHT: 0,
      totalHT: 100,
      tva: 17.6,
      totalTTC: 127.6,
      remise: 10,
      hbc: 5,
    } as Quote;

    const priceOffer = priceOfferService.createFromQuote(quote);

    expect(priceOffer.hbc).toBe(5);
  });
});
