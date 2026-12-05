import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CATEGORIES, LIFE_SITUATIONS, type CategoryEntry } from '@/lib/catalog/taxonomy';
import { filterMarketplaceServices, isUnopenableCatalogueTile, matchesServiceQuery, projectServiceDiscovery, resolveHomeServiceCategory, serviceDiscoveryCategories, serviceDiscoveryMenu, serviceDiscoverySituations } from '../serviceDiscoveryProjection';
import { buildServiceCategoryUrl, clearServiceDiscoveryQuery, readServiceDiscoveryQuery, updateServiceDiscoveryQuery } from '../serviceDiscoveryQuery';
import { isFocusHiddenPath, setFocusModeActive } from '@/lib/focus/focusMode';
// The projection contract below describes the full surface; focus mode narrows it (last suite).
beforeEach(() => setFocusModeActive(false));
afterEach(() => setFocusModeActive(true));
const categories = serviceDiscoveryCategories(CATEGORIES, false);
const blank = { query: '', category: '', situation: '' };
it.each([true, false])('excludes disabled product commerce for focus=%s without hiding working categories', focus => {
  const parent = CATEGORIES[0];
  const source = [{ ...parent, id: 'cat-food-entertainment' as CategoryEntry['id'], services: [
    { ...parent.services[0], id: 'market', path: '/market', status: 'available' as const },
    { ...parent.services[0], id: 'market-product', path: '/market/product/example?ref=old', status: 'available' as const },
  ] }];
  expect(serviceDiscoveryCategories(source, focus)).toEqual([]);
  const projected = serviceDiscoveryCategories(CATEGORIES, focus);
  expect(projected.flatMap(category => category.services).some(service => service.path === '/market')).toBe(false);
  expect(projected.flatMap(category => category.services).some(service => service.path === '/flowers')).toBe(true);
});
describe('canonical service projections and URL state', () => {
  it('keeps literal search words separate from category reset tokens', () => {
    const start = new URLSearchParams('ref=fixture&category=cat-home-services');
    expect(updateServiceDiscoveryQuery(start, 'q', 'all').toString()).toBe('ref=fixture&category=cat-home-services&q=all');
    expect(updateServiceDiscoveryQuery(start, 'category', 'all').toString()).toBe('ref=fixture');
  });
  it('preserves service IDs and destinations across modes, deduplicated by ID', () => {
    const rows = projectServiceDiscovery(categories, blank);
    expect(new Set(rows.map(row => row.service.id)).size).toBe(rows.length);
    for (const row of rows) expect(CATEGORIES.flatMap(category => category.services)).toContain(row.service);
    for (const situation of serviceDiscoverySituations(categories, LIFE_SITUATIONS)) {
      const filtered = projectServiceDiscovery(categories, { ...blank, situation: situation.code });
      expect(filtered.length).toBeGreaterThan(0);
      for (const row of filtered) expect(rows.find(item => item.service.id === row.service.id)?.service.path).toBe(row.service.path);
    }
  });
  it('exposes the full active category map at the first step, keeping yacht identity', () => {
    const menu = serviceDiscoveryMenu(CATEGORIES);
    expect(menu.primary.slice(0, 3).map(item => item.id)).toEqual(['cat-home-services', 'cat-transport', 'cat-business-legal']);
    expect(new Set(menu.primary.map(item => item.id))).toEqual(new Set(categories.filter(item => item.id !== 'cat-emergency').map(item => item.id)));
    expect(menu.primary[5].id).toBe('cat-pet-services');
    expect(menu.primary[6].id).toBe('cat-connectivity');
    expect(menu.more.map(item => item.id)).toEqual(['cat-emergency']);
    expect(menu.yacht).toBe(CATEGORIES.flatMap(item => item.services).find(item => item.id === 'yacht'));
    expect(menu.yacht?.path).toBe('/yachts');
    const limited = serviceDiscoveryMenu(CATEGORIES.filter(item => item.id !== 'cat-tourism'));
    expect(limited.yacht).toBeUndefined();
    expect(limited.primary.some(item => item.id === 'cat-tourism')).toBe(false);
    expect(serviceDiscoveryMenu(CATEGORIES.map(item => ({ ...item, status: 'soon' })))).toEqual({ primary: [], more: [], yacht: undefined });
  });
  it('never invents missing first-level categories or hides newly returned public categories', () => {
    const source = CATEGORIES.filter(item => ['cat-home-services', 'cat-transport'].includes(item.id));
    const limited = serviceDiscoveryMenu(source);
    expect(limited.primary.map(item => item.id)).toEqual(['cat-home-services', 'cat-transport']);
    expect(limited.primary.some(item => item.id === 'cat-business-legal')).toBe(false);
    const future = { ...source[1], id: 'future-public-category' as CategoryEntry['id'] };
    expect(serviceDiscoveryMenu([...source, future]).primary.map(item => item.id)).toContain(future.id);
  });
  it('promotes the already-declared legacy home alias while preserving its returned ID', () => {
    const home = CATEGORIES.find(item => item.id === 'cat-home-services')!;
    const legacy = { ...home, id: 'cat-home-living' as CategoryEntry['id'] };
    const source = CATEGORIES.map(item => item.id === home.id ? legacy : item);
    const menu = serviceDiscoveryMenu(source);
    expect(menu.primary[0].id).toBe('cat-home-living');
    expect(menu.more.some(item => item.id === legacy.id)).toBe(false);
    expect(projectServiceDiscovery(source, { ...blank, category: legacy.id }).map(row => row.service.id)).toEqual(home.services.map(service => service.id));
    expect(serviceDiscoveryMenu([{ ...legacy, status: 'soon' }]).primary).toEqual([]);
  });
  it.each(['cat-home-services', 'cat-home-living', 'home-services', 'services'])('retains active empty and filtered Home parent %s', id => {
    const source = CATEGORIES.find(item => item.id === 'cat-home-services')!;
    const empty = { ...source, id: id as CategoryEntry['id'], services: [] };
    expect(serviceDiscoveryCategories([empty])).toHaveLength(1);
    expect(serviceDiscoveryMenu([empty]).primary[0].id).toBe(id);
    const filtered = { ...empty, services: source.services.map(service => ({ ...service, status: 'soon' as const })) };
    expect(serviceDiscoveryCategories([filtered])[0].services).toEqual([]);
    expect(serviceDiscoveryCategories([{ ...empty, status: 'soon' }])).toEqual([]);
  });
  it('resolves exact identities and refuses inactive, missing or ambiguous child context', () => {
    const canonical = CATEGORIES.find(item => item.id === 'cat-home-services')!;
    const legacy = { ...canonical, id: 'cat-home-living' as CategoryEntry['id'] };
    expect(resolveHomeServiceCategory([canonical, legacy], legacy.id)).toMatchObject({ status: 'resolved', category: { id: legacy.id } });
    expect(resolveHomeServiceCategory([canonical, legacy])).toEqual({ status: 'unavailable', reason: 'ambiguous' });
    expect(resolveHomeServiceCategory([canonical, legacy], 'home-services', true)).toEqual({ status: 'unavailable', reason: 'ambiguous' });
    expect(resolveHomeServiceCategory([{ ...canonical, status: 'soon' }, legacy], canonical.id, true)).toEqual({ status: 'unavailable', reason: 'inactive' });
    expect(resolveHomeServiceCategory([legacy], canonical.id)).toEqual({ status: 'unavailable', reason: 'missing' });
    expect(resolveHomeServiceCategory([legacy], canonical.id, true)).toMatchObject({ status: 'resolved', category: { id: legacy.id } });
    expect(resolveHomeServiceCategory([legacy], 'cat-transport', true)).toEqual({ status: 'unavailable', reason: 'unknown' });
  });
  it('persists exact home child context until a parent/reset action clears it', () => {
    const initial = new URLSearchParams('category=cat-home-living&ref=trip');
    const child = updateServiceDiscoveryQuery(initial, 'category', 'ac', 'cat-home-living');
    expect(readServiceDiscoveryQuery(child)).toMatchObject({ category: 'ac', homeCategory: 'cat-home-living' });
    expect(updateServiceDiscoveryQuery(child, 'q', 'cleaning').get('home')).toBe('cat-home-living');
    expect(updateServiceDiscoveryQuery(child, 'browse', 'situations').get('home')).toBe('cat-home-living');
    expect(updateServiceDiscoveryQuery(child, 'category', 'cat-home-living').has('home')).toBe(false);
    expect(clearServiceDiscoveryQuery(child).toString()).toBe('ref=trip');
  });
  it('never invents associations for unknown service slugs or inactive entities', () => {
    const source = CATEGORIES[0];
    const injected = { ...source, services: [{ ...source.services[0], id: 'unmapped', situationCodes: undefined }] };
    expect(projectServiceDiscovery([injected], { ...blank, situation: 'arrival' })).toEqual([]);
    expect(serviceDiscoveryCategories([{ ...injected, status: 'soon' }])).toEqual([]);
    expect(serviceDiscoveryCategories([{ ...injected, services: [{ ...injected.services[0], status: 'pro' }] }])).toEqual([]);
    expect(projectServiceDiscovery(categories, { ...blank, category: 'unknown' })).toEqual([]);
  });
  it('requires all search terms and applies category/situation as an intersection', () => {
    expect(matchesServiceQuery('  air  CONDITIONING ', ['Air conditioning'])).toBe(true);
    expect(matchesServiceQuery('air yacht', ['Air conditioning'])).toBe(false);
    const rows = projectServiceDiscovery(categories, { query: 'transfer', category: 'cat-transport', situation: 'arrival' });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every(row => row.category.id === 'cat-transport' && row.service.situationCodes?.includes('arrival'))).toBe(true);
  });
  it('switches views without silently discarding combined filters or unrelated URL parameters', () => {
    const initial = new URLSearchParams('q=boat+%26+tour&category=cat-tourism&situation=tourist&ref=trip');
    const next = updateServiceDiscoveryQuery(initial, 'browse', 'situations');
    expect(readServiceDiscoveryQuery(next)).toEqual({ query: 'boat & tour', category: 'cat-tourism', homeCategory: '', situation: 'tourist', view: 'situations' });
    expect(initial.has('browse')).toBe(false);
    const reset = clearServiceDiscoveryQuery(next);
    expect(reset.toString()).toBe('ref=trip&browse=situations');
  });
  it.each(['constructor', '__proto__', 'unknown'])('keeps unsupported deep link %s explicit', category => {
    expect(readServiceDiscoveryQuery(new URLSearchParams({ category })).category).toBe(category);
  });
  it('treats explicit all bookmarks as an unfiltered catalogue', () => {
    expect(readServiceDiscoveryQuery(new URLSearchParams('category=all&situation=all'))).toMatchObject({ category: '', situation: '' });
  });
  it('uses the same text matcher for provider-only search without fabricating category IDs', () => {
    const offers = [{ name_en: 'Island service', name_ru: null, provider: { name: 'Synthetic team' } }];
    expect(filterMarketplaceServices(offers, 'synthetic island')).toEqual(offers);
    expect(filterMarketplaceServices(offers, 'unmatched')).toEqual([]);
    expect(offers[0]).not.toHaveProperty('category');
  });
  it('encodes category values and retains equivalent legacy home names', () => {
    const url = new URL(buildServiceCategoryUrl('a/b & c#d'), 'https://fixture.test');
    expect(url.pathname).toBe('/discover/services');
    expect(url.searchParams.get('category')).toBe('a/b & c#d');
    expect(readServiceDiscoveryQuery(new URLSearchParams('type=ac-repair')).category).toBe('ac');
  });
});
describe('focus mode narrows the service catalogue', () => {
  it('drops tiles that would bounce back to the catalogue, and categories left empty', () => {
    setFocusModeActive(true);
    try {
      const narrowed = serviceDiscoveryCategories(CATEGORIES);
      const paths = narrowed.flatMap(category => category.services.map(service => service.path));
      expect(paths.length).toBeGreaterThan(0);
      expect(paths.filter(path => isFocusHiddenPath(path))).toEqual([]);
      expect(categories.flatMap(category => category.services).some(service => isFocusHiddenPath(service.path))).toBe(true);
      expect(narrowed.length).toBeLessThanOrEqual(categories.length);
    } finally { setFocusModeActive(false); }
  });
});


it('projects an explicit focus snapshot without changing shared mode state', () => {
  setFocusModeActive(false);
  expect(serviceDiscoveryCategories(CATEGORIES, true).flatMap(category => category.services).some(service => isFocusHiddenPath(service.path))).toBe(false);
  setFocusModeActive(true);
  expect(serviceDiscoveryCategories(CATEGORIES, false).flatMap(category => category.services).some(service => isFocusHiddenPath(service.path))).toBe(true);
});

it('drops catalogue tiles whose category code the catalogue cannot open, only in focus mode', () => {
  const ids = (focus: boolean) => serviceDiscoveryCategories(CATEGORIES, focus).flatMap(category => category.services.map(service => service.id));
  for (const dead of ['laundry', 'locksmith', 'storage']) {
    expect(ids(true), dead).not.toContain(dead);
    expect(ids(false), dead).toContain(dead);
  }
  // Tiles that open a request category (directly or through a declared alias) stay.
  for (const live of ['plumbing', 'electrical', 'handyman', 'ac-repair', 'gardening', 'pest-control']) expect(ids(true), live).toContain(live);
  const known = new Set(['cat-transport']);
  expect(isUnopenableCatalogueTile('/services?category=laundry', known)).toBe(true);
  expect(isUnopenableCatalogueTile('/services?category=ac-repair', known)).toBe(false);
  expect(isUnopenableCatalogueTile('/discover/services?category=cat-transport', known)).toBe(false);
  expect(isUnopenableCatalogueTile('/services', known)).toBe(false);
  expect(isUnopenableCatalogueTile('/flowers?category=laundry', known)).toBe(false);
});
