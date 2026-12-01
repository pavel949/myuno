import { describe, expect, it } from 'vitest';
import { EMPTY_DRAFT, isCategoryComplete, parseOffer, priceUnitsFor, withOffer, type ListingApplicationDraft } from './listingOffers';
import { buildListingApplicationPayload, listingApplicationSummary } from './listingApplicationPayload';
import { buildListingCategoryTree, type CatalogueCategoryRow } from './listingCategories';

const ctx = { userId: 'user-1', email: 'owner@example.com', name: 'Owner', status: 'pending' as const, now: '2026-12-01T00:00:00.000Z' };

describe('listing offers', () => {
  it('accepts only the four offers', () => {
    expect(['rent', 'sale', 'experience', 'service'].map(parseOffer)).toEqual(['rent', 'sale', 'experience', 'service']);
    expect(parseOffer('product')).toBeNull();
    expect(parseOffer(null)).toBeNull();
  });

  it('rent price follows the rental term; sale has one asking price', () => {
    expect(priceUnitsFor('rent', 'daily')).toEqual(['night']);
    expect(priceUnitsFor('rent', 'monthly')).toEqual(['month']);
    expect(priceUnitsFor('rent', 'yearly')).toEqual(['year']);
    expect(priceUnitsFor('sale')).toEqual(['total']);
    expect(priceUnitsFor('experience')).toEqual(['person', 'group']);
    expect(priceUnitsFor('service')).toEqual(['fixed', 'from', 'request']);
  });

  it('changing the offer clears its category but keeps shared answers', () => {
    const rent: ListingApplicationDraft = { ...EMPTY_DRAFT, offer: 'rent', category_key: 'villa', subcategory_key: 'daily', title_ru: 'Вилла', price_unit: 'night' };
    const next = withOffer(rent, 'experience');
    expect(next).toMatchObject({ offer: 'experience', listing_type: 'service', title_ru: 'Вилла' });
    expect(next.category_key).toBeUndefined();
    expect(next.subcategory_key).toBeUndefined();
    expect(next.price_unit).toBeUndefined();
    expect(withOffer(rent, 'rent')).toBe(rent);
  });

  it('rent needs a term, a service needs its group, and no offer is never complete', () => {
    expect(isCategoryComplete({ ...EMPTY_DRAFT, offer: 'rent', category_key: 'villa' })).toBe(false);
    expect(isCategoryComplete({ ...EMPTY_DRAFT, offer: 'rent', category_key: 'villa', subcategory_key: 'monthly' })).toBe(true);
    expect(isCategoryComplete({ ...EMPTY_DRAFT, offer: 'sale', category_key: 'condo' })).toBe(true);
    expect(isCategoryComplete({ ...EMPTY_DRAFT, offer: 'service', category_key: 'cleaning' })).toBe(false);
    expect(isCategoryComplete({ ...EMPTY_DRAFT, offer: 'service', group_key: 'cat-home-living', category_key: 'cleaning' })).toBe(true);
    expect(isCategoryComplete({ ...EMPTY_DRAFT, category_key: 'villa' })).toBe(false);
  });
});

describe('saved listing application', () => {
  it('rent and sale save as property with the shared property type', () => {
    const rent = buildListingApplicationPayload({ ...EMPTY_DRAFT, offer: 'rent', category_key: 'villa', subcategory_key: 'monthly', district: 'rawai', price: 90000 }, ctx);
    expect(rent).toMatchObject({ listing_type: 'property', status: 'pending', property_type: 'villa', service_category: null, district: 'rawai', estimated_price: 90000, submitted_at: ctx.now });
    expect(rent.draft_data).toMatchObject({ offer: 'rent', subcategory_key: 'monthly', price_unit: 'month' });
    const sale = buildListingApplicationPayload({ ...EMPTY_DRAFT, offer: 'sale', category_key: 'condo', subcategory_key: 'freehold', price: 12000000 }, ctx);
    expect(sale).toMatchObject({ listing_type: 'property', property_type: 'condo' });
    expect(sale.draft_data).toMatchObject({ offer: 'sale', price_unit: 'total' });
  });

  it('experiences and services save as service with the catalogue category', () => {
    const tour = buildListingApplicationPayload({ ...EMPTY_DRAFT, offer: 'experience', category_key: 'tours', subcategory_key: 'island-hopping', price: 2500, price_unit: 'person' }, ctx);
    expect(tour).toMatchObject({ listing_type: 'service', service_category: 'tours', property_type: null, estimated_price: 2500 });
    const cleaning = buildListingApplicationPayload({ ...EMPTY_DRAFT, offer: 'service', group_key: 'cat-home-living', category_key: 'cleaning', districts_served: ['kata', 'karon'] }, ctx);
    expect(cleaning).toMatchObject({ listing_type: 'service', service_category: 'cleaning', district: 'kata' });
  });

  it('a price on request stores no amount, and a draft has no submission time', () => {
    const payload = buildListingApplicationPayload({ ...EMPTY_DRAFT, offer: 'service', group_key: 'g', category_key: 'c', price_unit: 'request', price: 500 }, { ...ctx, status: 'draft' });
    expect(payload.estimated_price).toBeNull();
    expect(payload.status).toBe('draft');
    expect('submitted_at' in payload).toBe(false);
  });

  it('a unit the offer does not allow falls back to the allowed one', () => {
    const payload = buildListingApplicationPayload({ ...EMPTY_DRAFT, offer: 'rent', category_key: 'villa', subcategory_key: 'daily', price_unit: 'year', price: 5000 }, ctx);
    expect(payload.draft_data.price_unit).toBe('night');
  });

  it('an application saved before the four offers keeps its own columns', () => {
    const legacy = buildListingApplicationPayload({ listing_type: 'product', product_category: 'food' }, ctx);
    expect(legacy).toMatchObject({ listing_type: 'product', product_category: 'food', property_type: null });
  });

  it('staff summary lists only answers that exist', () => {
    expect(listingApplicationSummary({ offer: 'experience', category_key: 'yacht', title_en: 'Sunset', districts_served: [] })).toEqual({ offer: 'experience', category_key: 'yacht', title: 'Sunset' });
    expect(listingApplicationSummary(null)).toEqual({});
  });
});

describe('listing categories from the catalogue', () => {
  const row = (slug: string, parent: string | null, group: string, status = 'available', sort = 0): CatalogueCategoryRow =>
    ({ id: slug, slug, name_en: slug, name_ru: slug, name_th: null, parent_id: parent, group_id: group, status, sort_order: sort });
  const groups = [{ id: 'g-arrive', slug: 'arrive' }, { id: 'g-live', slug: 'live' }, { id: 'g-invest', slug: 'invest' }];
  const rows = [
    row('cat-tourism', null, 'g-arrive'), row('tours', 'cat-tourism', 'g-arrive', 'available', 2), row('yacht', 'cat-tourism', 'g-arrive', 'available', 1),
    row('cat-home-living', null, 'g-live'), row('cleaning', 'cat-home-living', 'g-live'), row('storage', 'cat-home-living', 'g-live', 'soon'),
    row('pool', null, 'g-live'),
    row('cat-community', null, 'g-live'), row('community', 'cat-community', 'g-live', 'soon'),
    row('cat-real-estate', null, 'g-invest'), row('resale', 'cat-real-estate', 'g-invest'),
  ];

  it('experiences are the tourism children; services exclude tourism, property and unavailable categories', () => {
    const tree = buildListingCategoryTree(rows, groups);
    expect(tree.experiences.map(item => item.key)).toEqual(['yacht', 'tours']);
    expect(tree.serviceGroups.map(group => [group.key, group.categories.map(item => item.key)])).toEqual([
      ['cat-home-living', ['cleaning']],
      ['pool', ['pool']],
    ]);
  });
});
