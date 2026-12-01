/**
 * Two property marketplaces, never mixed in one menu:
 * Rent (nightly, monthly, yearly) and Buy (resale, new projects, land, commercial, hotel assets).
 * Top menu and section menu both resolve the marketplace here.
 */
import { APP_ROUTES } from '@/lib/config/routes';

export type PropertyMarket = 'rent' | 'buy';

const within = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Every sale-side catalogue; hotel listings here are assets for sale or lease to operators, not guest stays. */
const BUY_PATHS = [
  APP_ROUTES.PROPERTY_BUY, APP_ROUTES.OFFPLAN, APP_ROUTES.RESALE, APP_ROUTES.DEVELOPERS, APP_ROUTES.COMPLEXES,
  APP_ROUTES.COMMERCIAL, APP_ROUTES.LAND, APP_ROUTES.HOTELS, APP_ROUTES.NEWBUILDS, APP_ROUTES.GOAL_BUY,
];

/** `all` is the mixed catalogue; `null` means the address is outside both marketplaces. */
export function propertyMarket(pathname: string, search = ''): PropertyMarket | 'all' | null {
  if (BUY_PATHS.some(path => within(pathname, path))) return 'buy';
  if (!within(pathname, APP_ROUTES.PROPERTY) && !within(pathname, '/discover/stay')) return null;
  const params = new URLSearchParams(search);
  const mode = params.get('mode');
  if (mode === 'all') return 'all';
  return mode === 'buy' || mode === 'sale' || (!mode && params.get('f.listingType') === 'sale') ? 'buy' : 'rent';
}
