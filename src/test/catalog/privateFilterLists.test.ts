import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Districts, bedrooms, pool, parking, cuisines, yacht types, event categories, transmission and fuel
 * are shared lists (`lookup_values`, read through `useSharedList` / `useDistricts`).
 * This guard fails when a new private copy of one of them appears. The files below are the
 * known remaining holders (listing forms and offline fallbacks); the list may only shrink.
 */
const KNOWN_HOLDERS = [
  'src/components/property/UnitFields.tsx',
  'src/hooks/useAgentDeals.ts',
  'src/lib/config/transportTaxonomy.ts',
  'src/lib/config/verticalCategorySchemas.ts',
  'src/lib/filterRegistry.ts',
  'src/lib/leadVerticalConfig.ts',
  'src/lib/propertyTaxonomy.ts',
  'src/lib/vertical-specs/restaurant.ts',
  'src/lib/vertical-specs/transport.ts',
  'src/pages/admin/AdminRestaurants.tsx',
  'src/pages/property/PropertyConsultation.tsx',
  'src/pages/vendor/VendorRestaurants.tsx',
  'src/pages/vendor/VendorTransport.tsx',
  'src/types/thaiBusiness.ts',
];
const PRIVATE_LIST = /^(?:export )?const (?:BEDROOM_OPTIONS|TRANSMISSIONS|TRANSMISSION_TYPES|FUEL_TYPES|POOL_TYPE_OPTIONS|PARKING_TYPE_OPTIONS|poolTypes|parkingTypes|CUISINES|cuisineTypes|cuisineOptions|YACHT_TYPES|yachtTypeOptions|EVENT_CATEGORIES|eventCategoryOptions|PHUKET_DISTRICTS|THAI_DISTRICTS|DISTRICTS|AREA_GUIDES|transmissionTypes|fuelTypes)\b[^=\n]*=\s*(?:\[|[A-Z_]+\.map)/m;
/** Catalogue pages that must read these lists from the shared source, whatever the constant is called. */
const SHARED_ONLY = [
  'src/pages/restaurants/RestaurantsIndex.tsx',
  'src/pages/events/EventsIndex.tsx',
  'src/pages/yachts/YachtsIndex.tsx',
  'src/lib/discovery/yachtCatalogue.ts',
  'src/components/transport/TransportFilterSidebar.tsx',
  'src/components/property/AirbnbSearchBar.tsx',
  'src/hooks/usePropertyFilterOptions.ts',
  'src/hooks/usePropertyQuickFilters.ts',
  'src/components/home/HomeCatalogGalleries.tsx',
];
/** "Post a listing" files its categories, districts and departure points from the shared lists and the catalogue tables. */
const LISTING_FORM_DIR = 'src/components/listing-wizard';
const LISTING_FORM_PRIVATE_LIST = /const (?:PROPERTY_TYPES|SERVICE_CATEGORIES|PRODUCT_CATEGORIES|EXPERIENCE_CATEGORIES|DISTRICTS|CITIES|MARINAS)\b|<SelectItem value="[a-z-]+">/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'integrations' || name === '__tests__' ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|spec)\./.test(name) ? [path] : [];
  });
}
const root = process.cwd();
const holders = sourceFiles(join(root, 'src'))
  .filter(path => PRIVATE_LIST.test(readFileSync(path, 'utf8')))
  .map(path => relative(root, path).split('\\').join('/'))
  .sort();

describe('private copies of shared filter lists', () => {
  it('no new file defines its own copy', () => {
    expect(holders.filter(path => !KNOWN_HOLDERS.includes(path))).toEqual([]);
  });
  it('the known list only shrinks: every listed file still holds a copy', () => {
    expect(KNOWN_HOLDERS.filter(path => !holders.includes(path))).toEqual([]);
  });
  it('the listing form holds no category, district or city list of its own', () => {
    const offenders = sourceFiles(join(root, LISTING_FORM_DIR)).filter(path => LISTING_FORM_PRIVATE_LIST.test(readFileSync(path, 'utf8')));
    expect(offenders.map(path => relative(root, path))).toEqual([]);
    const steps = ['steps/CategoryStep.tsx', 'steps/DetailsStep.tsx'].map(name => readFileSync(join(root, LISTING_FORM_DIR, name), 'utf8')).join('\n');
    expect(steps).toMatch(/useSharedList\('property_type'\)/);
    expect(steps).toMatch(/useListingCategories/);
    expect(steps).toMatch(/useDistricts/);
  });
  it('catalogue filters read the shared lists', () => {
    expect(SHARED_ONLY.filter(path => holders.includes(path))).toEqual([]);
    for (const path of SHARED_ONLY) expect(readFileSync(join(root, path), 'utf8')).toMatch(/useSharedList|useDistricts|sharedList|bedroomFilter/);
  });
});
