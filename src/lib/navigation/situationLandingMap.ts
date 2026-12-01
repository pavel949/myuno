/**
 * Situation → marketing landing overrides.
 *
 * By default `/discover/:code` opens `SituationDetailPage` — a catalog view
 * listing services mapped to the life situation via `resolve_life_os_context`
 * RPC. For a few persona-like situations (developer, MC operator, service
 * vendor) the right destination is a **marketing landing**, not the catalog.
 *
 * Keep this map small and explicit. Adding a key here changes the click
 * target for *every* surface that renders situation links (NavigatorPageV3
 * "For you" list, NavigatorClusterSection rows, SituationCard, related
 * situations on SituationDetailPage).
 */
import { APP_ROUTES } from '@/lib/config/routes';

export const SITUATION_LANDING_OVERRIDES: Record<string, string> = {
  developer: APP_ROUTES.FOR_REAL_ESTATE_DEVELOPERS,        // /for-developers
  management_company: APP_ROUTES.FOR_MANAGEMENT_COMPANIES, // /for-management-companies
  vendor_onboarding: APP_ROUTES.VENDOR_JOIN,               // /vendor/join
  // One relocation entry: every "Переезд" situation link opens the relocation
  // page; its visa/bank/document catalogue stays linked from that page.
  relocation: APP_ROUTES.RELOCATE,                         // /relocate
};

// URL generation lives in `situationUrls.ts` (`buildSituationListUrl`) — the single
// helper used by every surface. Do not re-implement href logic here.
