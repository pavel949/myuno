import { describe, expect, it } from 'vitest';
import { matchPath } from 'react-router-dom';
import { mountedRoutes } from '../../../scripts/qa/content-route-inventory.mjs';
import { NAVIGATION_INDEX } from '@/lib/search/navigationIndex';
import { NAV_BY_ROLE } from '@/lib/navConfig';
import { GOAL_ENTRIES } from '@/lib/nav/goalEntries';
import { SIGNAL_ROUTE } from '@/lib/roleBlend';
import { SITUATION_LANDING_OVERRIDES } from '@/lib/navigation/situationLandingMap';

/** Link registries must point at mounted pages; the catch-all never counts. */
const patterns = mountedRoutes()
  .filter(route => !route.index && typeof route.path === 'string' && route.path !== '*' && route.path !== '/*' && !route.element.includes('NotFound'))
  .map(route => route.path as string);
const mounted = (href: string) => {
  const pathname = href.split(/[?#]/)[0] || '/';
  return patterns.some(pattern => matchPath({ path: pattern, end: true }, pathname));
};
const unmounted = (hrefs: string[]) => [...new Set(hrefs)].filter(href => !mounted(href));

describe('link registries resolve to mounted routes', () => {
  it('search navigation index', () => {
    expect(unmounted(NAVIGATION_INDEX.map(target => target.path))).toEqual([]);
  });
  it('role navigation bars', () => {
    expect(unmounted(Object.values(NAV_BY_ROLE).flat().map(item => item.path))).toEqual([]);
  });
  it('goal entries', () => {
    const hrefs = JSON.stringify(GOAL_ENTRIES).match(/"\/[^"]*"/g)?.map(value => JSON.parse(value) as string) ?? [];
    expect(hrefs.length).toBeGreaterThan(0);
    expect(unmounted(hrefs)).toEqual([]);
  });
  it('situation landing overrides', () => {
    expect(unmounted(Object.values(SITUATION_LANDING_OVERRIDES))).toEqual([]);
  });
});

describe('retired Life OS addresses', () => {
  it('stay mounted as redirects, so old links never reach a missing page', () => {
    expect(unmounted(['/life/arrival', '/life-flow/arrival'])).toEqual([]);
    const retired = mountedRoutes().filter(route => route.path === '/life/:code' || route.path === '/life-flow/:code');
    expect(retired.map(route => route.element.includes('LegacyLifeRedirect'))).toEqual([true, true]);
  });
  it('persona hints no longer point at the retired address', () => {
    expect(Object.values(SIGNAL_ROUTE).filter(path => path.startsWith('/life/'))).toEqual([]);
    expect(unmounted(Object.values(SIGNAL_ROUTE))).toEqual([]);
  });
});

describe('mounted-path check', () => {
  it('reports an unmounted path', () => {
    expect(unmounted(['/clearview', '/relocate'])).toEqual(['/clearview']);
  });
});
