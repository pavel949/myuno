import type { CategoryEntry, LifeSituationEntry, ServiceEntry } from '@/lib/catalog/taxonomy';
import { isHomeServiceCategoryId } from './publicServiceCategories';
import { isFocusHiddenPath, isFocusModeActive } from '@/lib/focus/focusMode';
import { SERVICE_CATEGORIES } from '@/lib/config/homeServiceFunctions';
import { readServiceDiscoveryQuery } from './serviceDiscoveryQuery';
import { APP_ROUTES } from '@/lib/config/routes';
import { MARKET_ENABLED } from '@/lib/config/marketAvailability';
import { toPathname } from '@/lib/focus/focusMode';

const CATALOGUE_PATHS = ['/services', '/discover/services'];
/**
 * True when a tile points back at this catalogue with a category code it cannot
 * open (no request category, no Home parent, no returned category). Such a tile
 * ends on "Unknown category", so focus mode drops it like a hidden app tile.
 */
export function isUnopenableCatalogueTile(path: string, categoryIds: ReadonlySet<string>): boolean {
  const [pathname, search = ''] = path.split('#', 1)[0].split('?');
  if (!CATALOGUE_PATHS.includes(pathname.replace(/\/$/, '') || '/')) return false;
  const code = readServiceDiscoveryQuery(new URLSearchParams(search)).category;
  return Boolean(code) && !categoryIds.has(code) && !isHomeServiceCategoryId(code)
    && !SERVICE_CATEGORIES.some(category => category.id === code);
}

const visible = (status: string | undefined) => !status || status === 'available' || status === 'info';
export function serviceDiscoveryCategories(categories: CategoryEntry[], focusMode = isFocusModeActive()) {
  const categoryIds = new Set(categories.map(category => category.id as string));
  return categories.filter(category => !['cat-real-estate', 'cat-partner-portal'].includes(category.id) && visible(category.status))
    .map(category => ({ ...category, services: category.services.filter(service => visible(service.status) && service.path.startsWith('/') && !service.path.startsWith('//')
      // Disabled product commerce must not be advertised, even outside focus mode.
      && (MARKET_ENABLED || (toPathname(service.path) !== APP_ROUTES.MARKET && !toPathname(service.path).startsWith(`${APP_ROUTES.MARKET}/`)))
      // Focus mode: a tile for a hidden app would only bounce back to this catalogue.
      && (!focusMode || (!isFocusHiddenPath(service.path) && !isUnopenableCatalogueTile(service.path, categoryIds)))) }))
    .filter(category => category.services.length > 0 || isHomeServiceCategoryId(category.id));
}

/** Resolve against returned inventory, not the first member of an alias family.
 * Compatibility links may use another declared alias only when the requested ID
 * was not returned and exactly one active Home parent exists. Stored child
 * context is exact: a removed/inactive parent never becomes a sibling.
 */
export function resolveHomeServiceCategory(source: CategoryEntry[], requestedId = '', allowAliasFallback = false):
  | { status: 'resolved'; category: CategoryEntry }
  | { status: 'unavailable'; reason: 'unknown' | 'inactive' | 'missing' | 'ambiguous' } {
  const active = serviceDiscoveryCategories(source).filter(category => isHomeServiceCategoryId(category.id));
  if (requestedId) {
    if (!isHomeServiceCategoryId(requestedId)) return { status: 'unavailable', reason: 'unknown' };
    const returned = source.filter(category => category.id === requestedId);
    if (returned.length) {
      const exact = active.filter(category => category.id === requestedId);
      if (!exact.length) return { status: 'unavailable', reason: 'inactive' };
      if (returned.length === 1 && exact.length === 1) return { status: 'resolved', category: exact[0] };
      return { status: 'unavailable', reason: 'ambiguous' };
    }
    if (!allowAliasFallback) return { status: 'unavailable', reason: 'missing' };
  }
  if (active.length === 1) return { status: 'resolved', category: active[0] };
  return { status: 'unavailable', reason: active.length ? 'ambiguous' : 'missing' };
}
export function serviceDiscoverySituations(categories: CategoryEntry[], situations: LifeSituationEntry[]) {
  const codes = new Set(categories.flatMap(category => category.services.flatMap(service => service.situationCodes ?? [])));
  return situations.filter(situation => situation.isActive && codes.has(situation.code));
}

/** Presentation order only: these are references to existing canonical entities. */
export function serviceDiscoveryMenu(categories: CategoryEntry[]) {
  const available = serviceDiscoveryCategories(categories);
  const home = available.find(category => isHomeServiceCategoryId(category.id));
  // Keep the full returned public category map visible at the first step. Only the
  // specialist emergency directory is progressively disclosed; legal/health/
  // family services must not require discovering an "all categories" control.
  const order = ['cat-transport', 'cat-business-legal', 'cat-health-wellness', 'cat-family-kids',
    'cat-pet-services', 'cat-connectivity', 'cat-food-delivery', 'cat-tourism', 'cat-leisure', 'cat-finance'];
  const rank = (id: string) => { const index = order.indexOf(id); return index < 0 ? order.length : index; };
  const primary = [home, ...available.filter(category => category !== home && category.id !== 'cat-emergency')
    .sort((a, b) => rank(a.id) - rank(b.id))]
    .filter((category): category is CategoryEntry => Boolean(category));
  const more = available.filter(category => category.id === 'cat-emergency');
  const yacht = available.flatMap(category => category.services).find(service => service.id === 'yacht');
  return { primary, more, yacht };
}
export function matchesServiceQuery(query: string, values: (string | undefined)[]) {
  const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().trim();
  const text = values.filter(Boolean).map(value => normalize(value!)).join(' ');
  return normalize(query).split(/\s+/).filter(Boolean).every(term => text.includes(term));
}
export function projectServiceDiscovery(categories: CategoryEntry[], filters: { query: string; category: string; situation: string }) {
  const seen = new Set<string>();
  return categories.flatMap(category => {
    if (filters.category && category.id !== filters.category) return [];
    return category.services.filter(service => {
      if (!serviceMatchesSituation(service, filters.situation)) return false;
      return matchesServiceQuery(filters.query, [service.labelRu, service.labelEn, service.labelTh, category.labelRu, category.labelEn, category.labelTh]);
    }).flatMap(service => {
      // Same canonical service may be associated with multiple categories.
      if (seen.has(service.id)) return [];
      seen.add(service.id);
      return [{ service, category }];
    });
  });
}
export function serviceMatchesSituation(service: ServiceEntry, code: string) {
  return !code || Boolean(service.situationCodes?.includes(code));
}

/**
 * Reuse only canonical taxonomy slugs from the returned public catalogue.
 * A synthetic home request template and a provider offer are not the same
 * thing, so do not infer a category association from a template identifier.
 */
export function providerOfferCategorySlugs(categories: CategoryEntry[], categoryId: string, childId = ''): string[] {
  const category = categories.find(item => item.id === categoryId);
  if (!category) return [];
  if (childId) return category.services.some(service => service.id === childId) ? [childId] : [];
  return [category.id, ...category.services.map(service => service.id)];
}

/** Text matching is limited to the already admitted public offer scope. */
export function filterMarketplaceServices<T extends { name_en: string; name_ru?: string | null; provider?: { name: string } | null }>(items: T[], query: string): T[] {
  return items.filter(item => matchesServiceQuery(query, [item.name_en, item.name_ru ?? undefined, item.provider?.name]));
}
