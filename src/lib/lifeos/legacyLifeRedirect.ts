import { APP_ROUTES } from '@/lib/config/routes';
import { buildSituationListUrl } from '@/lib/navigation/situationUrls';

/**
 * Where the retired `/life/:code` and `/life-flow/:code` addresses lead.
 * Returns null while the public list is still loading, the situation page (or its landing
 * override) for a listed situation, and the Life OS list for an unknown or hidden code.
 */
export function legacyLifeTarget(code: string | undefined, publicCodes: readonly string[] | undefined): string | null {
  if (!publicCodes) return null;
  return code && publicCodes.includes(code) ? buildSituationListUrl(code) : APP_ROUTES.DISCOVER_SITUATIONS;
}
