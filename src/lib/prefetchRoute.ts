/**
 * Route chunk prefetching — warms up lazy() page chunks before the user clicks.
 *
 * Why: every mini-app is `lazy(() => import('@/pages/.../Index'))`. The chunk
 * is only fetched when the user clicks the card, which adds 300-1500ms of
 * Suspense fallback. By calling the same `import()` on `pointerdown` /
 * `mouseenter`, the chunk is already in browser cache by the time React
 * mounts the lazy boundary.
 *
 * Pure side-effect — no React, no state. Safe to call many times (browser
 * dedupes the dynamic import).
 */

const inflight = new Set<string>();

// Speculative imports must not compete with the page on constrained connections.
// Actual navigation still uses the canonical router and imports normally.
function canPrefetch(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (!navigator.onLine || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return false;
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return !connection?.saveData && !['slow-2g', '2g'].includes(connection?.effectiveType ?? '');
}

/**
 * Map of /path → dynamic-import factory. Keep entries lean — these are the
 * mini-apps reachable from AllAppsDrawer / mobile nav. Adding a path here
 * does NOT affect bundle composition; it only enables hover-prefetch.
 */
const ROUTE_CHUNKS: Record<string, () => Promise<unknown>> = {
  // Beauty & wellness
  '/beauty': () => import('@/pages/beauty/BeautySpaIndex'),

  // Food & dining
  '/restaurants': () => import('@/pages/restaurants/RestaurantsIndex'),
  '/flowers': () => import('@/pages/flowers/FlowersIndex'),

  // Mobility
  '/transport': () => import('@/pages/transport/TransportIndex'),

  // Home services
  '/cleaning': () => import('@/pages/cleaning/CleaningIndex'),

  // Marketplace / classifieds
  '/classifieds': () => import('@/pages/classifieds/ClassifiedsIndex'),

  // Lifestyle
  '/fitness': () => import('@/pages/fitness/FitnessIndex'),
  '/pets': () => import('@/pages/pets/PetsIndex'),
  '/pharmacy': () => import('@/pages/pharmacy/PharmacyIndex'),
  '/education': () => import('@/pages/education/EducationIndex'),

  // Property hubs (heavy — biggest win from prefetch)
  '/property': () => import('@/pages/property/PropertyHub'),
  '/property/rent': () => Promise.all([
    import('@/pages/property/PropertyHub'),
    import('@/pages/property/PropertyLanding'),
  ]),
  '/property/search': () => Promise.all([
    import('@/pages/property/PropertyHub'),
    import('@/pages/property/PropertySearchPage'),
  ]),
  '/newbuilds': () => import('@/pages/newbuilds/NewbuildsLanding'),

  // Discovery & nav hubs
  '/discover': () => import('@/pages/discover/DiscoveryHubPage'),
  '/discover/buy': () => import('@/pages/discover/GoalEntryPage'),
  '/discover/services': () => import('@/pages/discover/GoalEntryPage'),
  '/experiences': () => import('@/pages/experiences/ExperiencesIndex'),
  '/services': () => import('@/pages/services/ServicesIndex'),
  '/map': () => import('@/pages/MapView'),
  '/bookings': () => import('@/pages/Bookings'),

  // Me / profile hub
  '/me': () => import('@/pages/me/MeFeed'),
  '/me/services': () => import('@/pages/me/MeServices'),
  '/me/bookings': () => import('@/pages/me/MeBookings'),
  '/me/payments': () => import('@/pages/me/MePayments'),
  '/me/documents': () => import('@/pages/me/MeDocuments'),
  '/me/requests': () => import('@/pages/me/MeRequests'),
  '/me/profile': () => import('@/pages/me/MeProfile'),

  // Wallet
  '/wallet': () => import('@/pages/Wallet'),
};

/**
 * Trigger chunk prefetch for `path`. No-op if already in flight or not in
 * the registry. Idempotent and silent on errors (network blips during a
 * hover should never surface to the user).
 */
export function prefetchRoute(path: string | undefined | null): void {
  if (!path || !canPrefetch()) return;
  // Normalise: strip query/hash, keep first segment + optional second segment
  const clean = path.split('?')[0].split('#')[0];

  // Try exact match first, then first-segment fallback (e.g. /beauty/123 → /beauty)
  const candidates = [clean, '/' + clean.split('/').filter(Boolean)[0]];

  for (const key of candidates) {
    const loader = ROUTE_CHUNKS[key];
    if (!loader) continue;
    if (inflight.has(key)) return;
    inflight.add(key);
    // Fire-and-forget. Browser cache handles dedup of the underlying request.
    loader().catch(() => {
      // Allow retry on next hover if the import failed (offline, transient).
      inflight.delete(key);
    });
    return;
  }
}

/**
 * Returns a ref-callback that prefetches `path` when the element first
 * scrolls into the viewport. Mobile-friendly (no hover required).
 *
 * Usage:
 *   <button ref={prefetchOnVisible('/beauty')} onClick={...} />
 */
export function prefetchOnVisible(path: string): (el: Element | null) => void {
  if (typeof IntersectionObserver === 'undefined') {
    return () => undefined;
  }
  let observer: IntersectionObserver | undefined;
  return (el: Element | null) => {
    observer?.disconnect();
    if (!el) return;
    const current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            prefetchRoute(path);
            current.disconnect();
            break;
          }
        }
      },
      { rootMargin: '200px' },
    );
    observer = current;
    current.observe(el);
  };
}
