/**
 * EventsIndex — Canonical consumer app: MiniAppLayout + CatalogCard
 * Search, filters, sort, results count, cross-sell all wired.
 */
import { useSharedList } from '@/hooks/useSharedList';
import { matchesListValue, optionsInUse, resolveListKey } from '@/lib/taxonomies/sharedList';
import { withSectionOptions } from '@/lib/taxonomies/filterSections';
import { useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUrlFilterState } from '@/hooks/useUrlFilterState';
import { Ticket } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useEvents } from '@/hooks/useEvents';
import { MiniAppLayout } from '@/components/miniapp/MiniAppLayout';
import { MARKETPLACE_CARD_GRID } from '@/design-system/ecosystemLayout';
import { CatalogCard } from '@/components/miniapp/CatalogCard';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/uno/EmptyState';
import { CrossSellSection } from '@/components/crosssell';
import { mapEventToCatalogCard } from '@/lib/adapters/catalogCardAdapters';
import { eventsFilterConfig } from '@/lib/filterRegistry';
import { withGeoSection } from '@/components/filters';
import { vertRowsToMarkers } from '@/lib/adapters/vertRowToMarker';
import type { FilterValues } from '@/components/filters/UniversalFilter';
import { usePersonaFilter } from '@/hooks/usePersonaFilter';

const ALL_CATEGORIES = { id: 'all', labelEn: 'All', labelRu: 'Все' };

const SORT_OPTIONS = [
  { id: 'date_asc', labelEn: 'Soonest', labelRu: 'Ближайшие' },
  { id: 'recommended', labelEn: 'Recommended', labelRu: 'Рекомендуемые' },
  { id: 'price_low', labelEn: 'Price: Low', labelRu: 'Цена ↑' },
  { id: 'price_high', labelEn: 'Price: High', labelRu: 'Цена ↓' },
];

export default function EventsIndex() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  // Search, category, filters and sort live in the address so Back and shared links restore them.
  const { search: searchQuery, category: selectedCategory, filters: filterValues, setSearch: setSearchQuery, setCategory: setSelectedCategory, setFilters: setFilterValues } = useUrlFilterState();
  const [params, setParams] = useSearchParams();
  const requestedSort = params.get('sort');
  const sortBy = SORT_OPTIONS.some(option => option.id === requestedSort) ? requestedSort as string : 'date_asc';
  const setSortBy = useCallback((value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (value === 'date_asc') next.delete('sort'); else next.set('sort', value);
    return next;
  }, { replace: true }), [setParams]);
  const isRu = language === 'ru';
  const { applyFilter: applyPersonaFilter } = usePersonaFilter();

  // Events are loaded once; the category is matched here against the shared event list.
  const { events, isLoading } = useEvents();
  const { options: categoryList } = useSharedList('event_category');
  // Category chips: shared entries that have events. Stored spellings of one category share one chip.
  const categories = useMemo(() => [
    ALL_CATEGORIES,
    ...optionsInUse(categoryList, events.map(e => resolveListKey(e.category, categoryList))).map(c => ({ id: c.key, labelEn: c.labelEn, labelRu: c.labelRu })),
  ], [events, categoryList]);

  const formatDate = useCallback((dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString(isRu ? 'ru-RU' : 'en-US', {
      day: 'numeric', month: 'short', weekday: 'short',
    });
  }, [isRu]);

  const filterActiveCount = useMemo(() => {
    return Object.values(filterValues).filter(v =>
      Array.isArray(v) ? v.length > 0 : v != null
    ).length;
  }, [filterValues]);

  const filteredAndSorted = useMemo(() => {
    let result = [...events];

    if (selectedCategory !== 'all') {
      result = result.filter(e => matchesListValue(e.category, selectedCategory, categoryList));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(e =>
        (e.title_en?.toLowerCase().includes(q)) ||
        (e.title_ru?.toLowerCase().includes(q))
      );
    }

    const categoryFilter = filterValues.category as string[] | undefined;
    if (categoryFilter?.length) {
      result = result.filter(e => categoryFilter.some(selected => matchesListValue(e.category, selected, categoryList)));
    }

    const dateFilter = filterValues.date as string | undefined;
    if (dateFilter) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const endOfWeek = new Date(today);
      endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));

      result = result.filter(e => {
        if (!e.event_date) return false;
        const d = new Date(e.event_date);
        switch (dateFilter) {
          case 'today': return d >= today && d < tomorrow;
          case 'tomorrow': { const dayAfter = new Date(tomorrow); dayAfter.setDate(dayAfter.getDate() + 1); return d >= tomorrow && d < dayAfter; }
          case 'this-week': return d >= today && d <= endOfWeek;
          case 'this-weekend': { const sat = new Date(today); sat.setDate(sat.getDate() + (6 - sat.getDay())); const mon = new Date(sat); mon.setDate(mon.getDate() + 2); return d >= sat && d < mon; }
          case 'this-month': { const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0); return d >= today && d <= endOfMonth; }
          default: return true;
        }
      });
    }

    switch (sortBy) {
      case 'date_asc':
        result.sort((a, b) => {
          const da = a.event_date ? new Date(a.event_date).getTime() : Infinity;
          const db = b.event_date ? new Date(b.event_date).getTime() : Infinity;
          return da - db;
        });
        break;
      case 'price_low':
        result.sort((a, b) => (a.price ?? 999999) - (b.price ?? 999999));
        break;
      case 'price_high':
        result.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
        break;
    }

    // Persona filter — uses category + tags as the synthetic tag pool.
    result = applyPersonaFilter(result, (e) => {
      const raw = e as unknown as Record<string, unknown>;
      const tags = (raw.tags as string[] | null) ?? [];
      return [...tags, raw.category as string].filter(Boolean) as string[];
    });

    return result;
  }, [events, searchQuery, filterValues, sortBy, applyPersonaFilter, selectedCategory, categoryList]);

  const handleFilterChange = useCallback((values: FilterValues) => {
    setFilterValues(values);
  }, [setFilterValues]);

  return (
    <MiniAppLayout
      title={isRu ? 'Афиша' : 'Events'}
      subtitle={isRu ? `Найдено: ${filteredAndSorted.length}` : `${filteredAndSorted.length} results`}
      fallbackPath="/discover"
      showSearch
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={isRu ? 'Поиск событий...' : 'Search events...'}
      showHero={false}
      catalogIntro={{
        title: isRu ? 'Куда пойти на Пхукете' : 'What’s on in Phuket',
        description: isRu
          ? 'Вечеринки, шоу, спорт и живая музыка. Дата, место и стоимость указаны в карточке события.'
          : 'Parties, shows, sport and live music. Date, venue and price are shown on each event.',
      }}
      categories={categories}
      selectedCategory={selectedCategory}
      onCategoryChange={setSelectedCategory}
      filterConfig={withGeoSection(withSectionOptions(eventsFilterConfig, 'category', categories.slice(1)))}
      filterValues={filterValues}
      onFilterChange={handleFilterChange}
      filterActiveCount={filterActiveCount}
      mapMarkers={vertRowsToMarkers(filteredAndSorted)}
      onMapMarkerSelect={(id) => navigate(`/events/${id}`)}
      mapIconChar="🎟"
      resultsCount={filteredAndSorted.length}
      resultsLabel={isRu ? 'События' : 'Events'}
      sortOptions={SORT_OPTIONS}
      sortValue={sortBy}
      onSortChange={setSortBy}
    >
      {isLoading ? (
        <div className={MARKETPLACE_CARD_GRID}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title={isRu ? 'События не найдены' : 'No events found'}
          description={isRu ? 'Попробуйте изменить фильтры' : 'Try adjusting your filters'}
        />
      ) : (
        <div className={MARKETPLACE_CARD_GRID}>
          {filteredAndSorted.map(event => (
            <CatalogCard key={event.id} {...mapEventToCatalogCard(event, language, navigate, formatDate)} />
          ))}
        </div>
      )}

      <CrossSellSection currentVertical="events" className="mt-8" />
    </MiniAppLayout>
  );
}
