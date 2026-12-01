import { describe, expect, it } from 'vitest';
import { propertyMarket } from './propertyMarkets';

describe('property marketplaces stay separate', () => {
  it.each([
    ['/property/rent', '', 'rent'],
    ['/property/search', '?mode=rent&tenancy=long', 'rent'],
    ['/property/search', '?mode=buy', 'buy'],
    ['/property/buy', '', 'buy'],
    ['/property/resale', '', 'buy'],
    ['/property/offplan/search', '', 'buy'],
    ['/newbuilds/map', '', 'buy'],
    ['/property/land', '', 'buy'],
    ['/property/commercial', '', 'buy'],
    // Hotel listings are assets for sale or operator lease, not guest stays.
    ['/property/hotels', '', 'buy'],
    ['/property/search', '?mode=all', 'all'],
    ['/experiences', '', null],
  ])('%s%s belongs to %s', (pathname, search, market) => {
    expect(propertyMarket(pathname, search)).toBe(market);
  });
});
