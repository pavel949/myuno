/**
 * NavigatorPage v3 — civic-grade /discover surface.
 *
 * Single vertical column: compact role+search row → "For you" top-3 → first 3
 * clusters as compact lists, role-gated. Additional clusters collapsed behind
 * "More". One source of truth for service counts (RPC).
 * Calm, authoritative, GOV-style — answers one question per screen:
 * "what should I do next?".
 */
import { usePublicLifeSituations } from '@/hooks/usePublicLifeSituations';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';
import { AppLayout } from '@/components/layout/AppLayout';
import { useLifeSituations, useLifeOSRole, type LifeOSRole } from '@/hooks/useLifeOS';
import { useSituationServiceCounts } from '@/hooks/useSituationServiceCounts';
import { useUserPersonas } from '@/hooks/useUserPersonas';
import { rankSituationsByPersonas } from '@/lib/situationBlend';
import { LifeOsPageHeader, LIFE_OS_CONTAINER, LIFE_OS_SECTION_TITLE } from './LifeOsPageHeader';
import { APP_ROUTES } from '@/lib/config/routes';
import { ROLE_META } from '@/lib/roleBlend';
import { RoleSheet } from '@/components/home/RoleSheet';

import { cn } from '@/lib/utils';
import { CLUSTER_LIFE_SITUATIONS, type ClusterId } from '@/lib/catalog/taxonomy';
import { buildSituationSections } from '@/lib/navigation/situationSections';
import { getWhatsAppUrl } from '@/lib/config/contacts';
import { createErrorHandler } from '@/lib/errorHandler';
import { NavigatorClusterSection } from './NavigatorClusterSection';
import { SituationList } from './SituationList';
import { PersonalGrid, PERSONAL_GRID_DEFAULT_LIMIT, usePersonalGridServiceIds } from '@/components/superapp/PersonalGrid';
import { useDiscoverFilter } from './useDiscoverFilter';

const errorLog = createErrorHandler('NavigatorPageV3');

const CLUSTER_ORDER: ClusterId[] = ['arrive', 'live', 'legal', 'manage', 'invest', 'build'];
const MAX_VISIBLE_CLUSTERS = 3;
const FOR_YOU_LIMIT = 3;


/** Which clusters each LifeOSRole sees, in order (first = default emphasis). */
const ROLE_VISIBLE_CLUSTERS: Record<LifeOSRole, ClusterId[]> = {
  guest:     ['arrive', 'live', 'legal'],
  resident:  ['live', 'legal', 'arrive'],
  owner:     ['manage', 'live', 'legal', 'invest'],
  mc:        ['manage', 'legal', 'invest'],
  investor:  ['invest', 'manage', 'legal', 'build'],
  developer: ['build', 'invest', 'manage', 'legal'],
  vendor:    ['manage', 'legal', 'live'],
};

/** Clusters explicitly hidden per role — never shown, even in "Other areas". */
const ROLE_HIDDEN_CLUSTERS: Record<LifeOSRole, ClusterId[]> = {
  guest:     ['manage', 'build', 'invest'],
  resident:  ['manage', 'build'],
  owner:     ['build'],
  mc:        ['build'],
  investor:  [],
  developer: [],
  vendor:    ['build', 'invest'],
};

/** Build situationCode -> primary clusterId map from SSOT. */
function buildSituationClusterMap(): Record<string, ClusterId> {
  const map: Record<string, { clusterId: ClusterId; weight: number; isPrimary: boolean }> = {};
  for (const link of CLUSTER_LIFE_SITUATIONS) {
    const existing = map[link.situationCode];
    if (
      !existing ||
      (link.isPrimary && !existing.isPrimary) ||
      (link.isPrimary === existing.isPrimary && link.weight > existing.weight)
    ) {
      map[link.situationCode] = {
        clusterId: link.clusterId,
        weight: link.weight,
        isPrimary: link.isPrimary,
      };
    }
  }
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.clusterId]));
}

/** situationCode -> primary clusterId — derived from a static SSOT, computed once. */
const SITUATION_CLUSTER_MAP: Record<string, ClusterId> = buildSituationClusterMap();

export default function NavigatorPageV3() {
  const { language, t } = useLanguage();
  const isRu = language === 'ru';
  // Lists show visitor-facing situations; labels still resolve every code, including role mirrors.
  const { data: situations, isLoading, isError, refetch } = usePublicLifeSituations();
  const { data: allSituations } = useLifeSituations();
  const { data: counts, isError: countsError } = useSituationServiceCounts();
  const { personas, effectivePersonas, togglePersona, setPersonas, isLoading: personasLoading, isToggling, isSetting, error: personasError } = useUserPersonas();
  const role = useLifeOSRole();
  // Shared UI state (search query + selected situation) lives in the URL —
  // browser back/forward restores it without re-applying the filter.
  const { query, setQuery, mapUrl } = useDiscoverFilter();
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [showMore, setShowMore] = useState(false);

  // Service counts are an enhancement, not a blocker — but surface the failure
  // to monitoring instead of silently showing every situation as "open".
  useEffect(() => {
    if (countsError) {
      errorLog.silent(new Error('useSituationServiceCounts failed'), 'load_service_counts');
    }
  }, [countsError]);

  const rankedSituations = useMemo(() => {
    if (!situations) return [];
    return rankSituationsByPersonas(situations, effectivePersonas);
  }, [situations, effectivePersonas]);

  const filteredSituations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rankedSituations;
    return rankedSituations.filter((s) => {
      const haystack = [s.title_ru, s.title_en, s.description_ru, s.description_en, s.code]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rankedSituations, query]);

  // code -> {ru,en} label map for MiniAppCard hint resolution
  const situationLabels = useMemo(() => {
    const m: Record<string, { ru: string; en: string }> = {};
    for (const s of allSituations ?? []) {
      m[s.code] = { ru: s.title_ru, en: s.title_en };
    }
    return m;
  }, [allSituations]);

  const roleClusters = ROLE_VISIBLE_CLUSTERS[role];
  const hiddenClusters = ROLE_HIDDEN_CLUSTERS[role];

  /**
   * Single source of truth for the whole surface: "For you" claims its rows
   * first, cluster buckets get what is left. Nothing can appear twice.
   */
  const sections = useMemo(
    () =>
      buildSituationSections({
        situations: filteredSituations,
        clusterOf: (s) => SITUATION_CLUSTER_MAP[s.code] ?? 'live',
        allowedClusters: CLUSTER_ORDER.filter((cid) => !hiddenClusters.includes(cid)),
        featuredLimit: FOR_YOU_LIMIT,
        flat: Boolean(query),
      }),
    [filteredSituations, hiddenClusters, query],
  );

  const forYou = sections.featured;

  // Role-gated cluster order — show at most 3 primary clusters, rest collapsible
  const visibleClusters = useMemo(() => {
    const withContent = sections.clustersWithContent;
    const rolePrimary = roleClusters.filter((cid) => withContent.includes(cid));
    const other = withContent.filter((cid) => !rolePrimary.includes(cid));
    return {
      primary: rolePrimary.slice(0, MAX_VISIBLE_CLUSTERS),
      rest: [...rolePrimary.slice(MAX_VISIBLE_CLUSTERS), ...other],
    };
  }, [roleClusters, sections]);

  /** Service ids already rendered in the page-level "For you" grid. */
  const personalGridServiceIds = usePersonalGridServiceIds(PERSONAL_GRID_DEFAULT_LIMIT);


  const hasRealPersonas = personas.length > 0;

  const roleLabel = useMemo(() => {
    if (!hasRealPersonas) return t('discover.roleEmpty');
    const firstPersona = effectivePersonas[0];
    const meta = ROLE_META[firstPersona];
    if (!meta) return firstPersona;
    return isRu ? meta.labelRu : meta.label;
  }, [hasRealPersonas, effectivePersonas, isRu, t]);

  return (
    <AppLayout>
      <div className={LIFE_OS_CONTAINER}>
        <LifeOsPageHeader title={t('discover.title')} lead={t('discover.subtitle')}>
          {/* Role + search single row */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setRoleSheetOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2.5 text-[13px] font-medium border border-border text-foreground hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors shrink-0 min-h-[44px] self-start sm:self-auto"
              aria-label={t('discover.editRole')}
            >
              <span className="text-muted-foreground">
                {t('discover.role')}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 bg-muted border-l-2 border-primary">
                {roleLabel}
              </span>
              <SlidersHorizontal aria-hidden="true" className="w-3 h-3 text-muted-foreground" strokeWidth={2} />
            </button>

            <div className="relative w-full min-w-0 sm:flex-1">
              <Search
                aria-hidden="true"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('discover.search.placeholder')}
                className={cn(
                  'w-full pl-[46px] pr-12 py-3.5 text-[14px] outline-none',
                  'border border-border bg-card text-foreground placeholder:text-muted-foreground',
                  'focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30',
                )}
                aria-label={t('discover.search.label')}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="ds-focus absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={t('discover.clearSearch')}
                >
                  <X aria-hidden="true" className="w-4 h-4" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>

          {/* Map link */}
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-0">
            <Link
              to={APP_ROUTES.RELOCATE}
              className="ds-focus inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
            >
              {pickLang(language, { ru: 'План переезда за 9 шагов', en: 'Relocation plan in 9 steps', th: 'แผนย้ายถิ่นฐาน 9 ขั้นตอน' })}
            </Link>
            <Link
              to={mapUrl}
              className="ds-focus inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
            >
              <MapPin aria-hidden="true" className="w-3.5 h-3.5" strokeWidth={1.75} />
              {t('discover.map')}
            </Link>
          </div>
        </LifeOsPageHeader>

        {/* Unified loading / error surface — same component that renders the rows,
            so a failure never leaves sections in different states. */}
        {(isError || isLoading) && (
          <SituationList
            situations={[]}
            source="navigator_v3_root"
            variant="prominent"
            isError={isError}
            isLoading={isLoading}
            skeletonCount={6}
            onRetry={isError ? () => { void refetch(); } : undefined}
            className="mb-6"
          />
        )}


        {/* Personalized mini-apps grid (superapp surface) */}
        {!isLoading && !query && (
          <div className="-mx-4 md:-mx-6 mb-8">
            <PersonalGrid limit={8} />
          </div>
        )}

        {/* "For you" situations */}
        {!isLoading && !query && forYou.length > 0 && (
          <section className="mb-10" aria-labelledby="for-you-title">
            <header className="flex items-baseline justify-between gap-3 pb-3 mb-1 border-b border-border">
              <h2
                id="for-you-title"
                className={LIFE_OS_SECTION_TITLE}
              >
                {t('discover.forYou')}
              </h2>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {forYou.length}
              </span>
            </header>
            <SituationList
              situations={forYou}
              counts={counts}
              source="navigator_v3_for_you"
              variant="prominent"
            />

          </section>
        )}

        {/* Primary clusters */}
        {!isLoading && filteredSituations.length > 0 && (
          <div className="space-y-10">
            {visibleClusters.primary.map((cid) => (
              <NavigatorClusterSection
                key={cid}
                clusterId={cid}
                situations={sections.byCluster[cid]}

                counts={counts}
                situationLabels={situationLabels}
                excludeServiceIds={personalGridServiceIds}
              />
            ))}
          </div>
        )}

        {/* Other clusters (collapsed behind "More") */}
        {!isLoading && visibleClusters.rest.length > 0 && (
          <div className="mt-12">
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 border border-border text-[13px] font-medium text-muted-foreground hover:text-foreground hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
            >
              {showMore ? t('discover.showLess') : t('discover.moreAreas').replace('{count}', String(visibleClusters.rest.length))}
              <ChevronDown
                aria-hidden="true"
                className={cn('w-4 h-4 transition-transform', showMore && 'rotate-180')}
                strokeWidth={1.75}
              />
            </button>
            {showMore && (
              <div className="mt-8 pt-8 border-t border-border space-y-10">
                {visibleClusters.rest.map((cid) => (
                  <NavigatorClusterSection
                    key={cid}
                    clusterId={cid}
                    situations={sections.byCluster[cid]}
                    counts={counts}
                    hideAppGrid
                    situationLabels={situationLabels}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Empty search */}
        {!isLoading && situations && situations.length > 0 && filteredSituations.length === 0 && (
          <div className="text-center py-16 border border-border">
            <p className="text-muted-foreground text-sm mb-4">
              {t('discover.emptySearch').replace('{query}', query)}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[13px] underline text-primary hover:no-underline"
            >
              {t('discover.clearSearchAction')}
            </button>
          </div>
        )}

        {/* Empty DB */}
        {!isLoading && situations && situations.length === 0 && (
          <div className="border border-border bg-card p-8 text-center">
            <h2 className="text-[18px] font-serif font-semibold text-foreground mb-2">
              {t('discover.situationsSoon')}
            </h2>
            <a
              href={getWhatsAppUrl(
                isRu
                  ? 'Здравствуйте! Подскажите по сервисам myUNO.'
                  : 'Hello! I have a question about myUNO services.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 text-[13px] underline text-primary hover:no-underline"
            >
              {t('discover.contactConcierge')}
            </a>
          </div>
        )}
      </div>

      <RoleSheet
        open={roleSheetOpen}
        personas={personas}
        onClose={() => setRoleSheetOpen(false)}
        onToggle={togglePersona}
        onReorder={setPersonas}
        isBusy={personasLoading || isToggling || isSetting}
        hasError={!!personasError}
      />
    </AppLayout>
  );
}
