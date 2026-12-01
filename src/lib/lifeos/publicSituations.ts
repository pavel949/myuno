/**
 * Which Life OS situations are listed to visitors.
 *
 * Titles, order and content stay in the database (`life_situations`). This only decides
 * what a public list shows:
 *  - codes that mirror an account role ("Tourist", "Investor") are audience filters, not situations;
 *  - a situation with no scenarios and no linked services has nothing to offer yet.
 * Hidden situations still open by direct link and stay editable in the admin.
 */
export const ROLE_SITUATION_CODES: ReadonlySet<string> = new Set([
  'tourist', 'resident', 'investor', 'developer', 'property_owner', 'vendor_onboarding', 'management_company',
]);

type Listable = { id: string; code: string; priority?: number | null };

export function listPublicSituations<T extends Listable>(
  situations: readonly T[],
  /** Linked services per situation id; `undefined` = not known, so emptiness is not assumed. */
  serviceCounts: Record<string, number> | undefined,
  /** Situation ids that have at least one active scenario; `undefined` = not known. */
  scenarioSituationIds: ReadonlySet<string> | undefined,
): T[] {
  const contentKnown = serviceCounts !== undefined && scenarioSituationIds !== undefined;
  const services = (s: T) => serviceCounts?.[s.id] ?? 0;
  const guided = (s: T) => Boolean(scenarioSituationIds?.has(s.id));
  return situations
    .filter(s => !ROLE_SITUATION_CODES.has(s.code))
    .filter(s => !contentKnown || guided(s) || services(s) > 0)
    // Guided situations (with step-by-step scenarios) lead; then admin priority; then richer ones.
    .map((s, index) => ({ s, index }))
    .sort((a, b) =>
      Number(guided(b.s)) - Number(guided(a.s))
      || (b.s.priority ?? 0) - (a.s.priority ?? 0)
      || services(b.s) - services(a.s)
      || a.index - b.index)
    .map(x => x.s);
}
