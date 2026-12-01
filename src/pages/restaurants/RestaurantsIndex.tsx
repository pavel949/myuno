/**
 * RestaurantsIndex — Canonical consumer app: MiniAppLayout + CatalogCard
 * Search, filters, sort, map, results count all wired.
 */
import { useSharedList } from '@/hooks/useSharedList';
import { optionsInUse, resolveListKey, resolveListKeysInText } from '@/lib/taxonomies/sharedList';
import { withSectionOptions } from '@/lib/taxonomies/filterSections';
import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtensilsCrossed, MapPin, ArrowUpDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { MARKETPLACE_CARD_GRID } from '@/design-system/ecosystemLayout';
import { MiniAppLayout, CatalogCard } from '@/components/miniapp';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/uno/EmptyState';
import { useRestaurants } from '@/hooks/useRestaurants';
import { useDistricts } from '@/hooks/useDistricts';
import { matchesDistrict, resolveDistrictKey } from '@/lib/taxonomies/districts';
import { CrossSellSection } from '@/components/crosssell';
import { mapRestaurantToCatalogCard } from '@/lib/adapters/catalogCardAdapters';
import { restaurantFilterConfig } from '@/lib/filterRegistry';
import { withGeoSection } from '@/components/filters';
import { vertRowsToMarkers } from '@/lib/adapters/vertRowToMarker';
import { APP_ROUTES } from '@/lib/config/routes';
import type { FilterValues } from '@/components/filters/UniversalFilter';
import { Button } from '@/components/ui/button';
import { pickLang } from '@/lib/i18n/pickLang';
import { usePersonaFilter } from '@/hooks/usePersonaFilter';
import { PersonaFilterChip } from '@/components/landings/PersonaFilterChip';
import { cn } from '@/lib/utils';

const ALL_CUISINES = { id: 'all', labelEn: 'All', labelRu: 'Все' };


const SORT_OPTIONS = [
  { id: 'recommended', labelEn: 'Recommended', labelRu: 'Рекомендуемые' },
  { id: 'rating', labelEn: 'Top Rated', labelRu: 'По рейтингу' },
  { id: 'price_low', labelEn: 'Price: Low', labelRu: 'Цена ↑' },
  { id: 'price_high', labelEn: 'Price: High', labelRu: 'Цена ↓' },
];

export default function RestaurantsIndex() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const isRu = language === 'ru';

  const [selectedCuisine, setSelectedCuisine] = useState('all');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [sortBy, setSortBy] = useState('recommended');

  const { applyFilter: applyPersonaFilter, personaTags, clearPersona } = usePersonaFilter();

  // The catalogue is loaded once; cuisine is matched here because records store it as free text.
  const { restaurants, isLoading, error, refetch } = useRestaurants();

  // Cuisine chips come from the shared cuisine list, limited to cuisines that have restaurants.
  // "Thai Fine Dining" counts as Thai; "Seafood / International" as both.
  const { options: cuisineList } = useSharedList('cuisine');
  const cuisines = useMemo(() => {
    const present = restaurants.flatMap(r => resolveListKeysInText(r.cuisine, cuisineList));
    return [ALL_CUISINES, ...optionsInUse(cuisineList, present).map(c => ({ id: c.key, labelEn: c.labelEn, labelRu: c.labelRu }))];
  }, [restaurants, cuisineList]);

  // Area chips come from the shared district list, limited to districts that have restaurants.
  // Stored spellings ("Cherng Talay" / "Cherngtalay") resolve to one shared key.
  const { districts } = useDistricts();
  const areas = useMemo(() => {
    const present = new Set(restaurants.map(r => resolveDistrictKey(r.district, districts)).filter(Boolean));
    return districts.filter(d => present.has(d.key));
  }, [restaurants, districts]);

  const filterActiveCount = useMemo(() => {
    return Object.values(filterValues).filter(v =>
      Array.isArray(v) ? v.length > 0 : v != null
    ).length;
  }, [filterValues]);

  const filteredAndSorted = useMemo(() => {
    let result = [...restaurants];

    if (selectedCuisine !== 'all') {
      result = result.filter(r => resolveListKeysInText(r.cuisine, cuisineList).includes(selectedCuisine));
    }

    if (selectedArea) {
      result = result.filter(r => matchesDistrict(r.district, selectedArea, districts));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(r =>
        (r.name_en?.toLowerCase().includes(q)) ||
        (r.name_ru?.toLowerCase().includes(q))
      );
    }

    const cuisineFilter = filterValues.cuisine as string[] | undefined;
    if (cuisineFilter?.length) {
      result = result.filter(r => {
        const tags = ((r as unknown as Record<string, unknown>).cuisine_tags as string[] | null) ?? [];
        const keys = new Set([...resolveListKeysInText(r.cuisine, cuisineList), ...tags.map(tag => resolveListKey(tag, cuisineList))]);
        return cuisineFilter.some(selected => keys.has(selected));
      });
    }

    const dietaryFilter = filterValues.dietary as string[] | undefined;
    if (dietaryFilter?.length) {
      result = result.filter(r => {
        const tags = (r as unknown as Record<string, unknown>).dietary_options as string[] | null;
        return tags?.some(t => dietaryFilter.includes(t));
      });
    }

    switch (sortBy) {
      case 'rating':
        result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        break;
      case 'price_low':
        result.sort((a, b) => {
          const pa = (a as unknown as Record<string, unknown>).avg_price as number ?? 999999;
          const pb = (b as unknown as Record<string, unknown>).avg_price as number ?? 999999;
          return pa - pb;
        });
        break;
      case 'price_high':
        result.sort((a, b) => {
          const pa = (a as unknown as Record<string, unknown>).avg_price as number ?? 0;
          const pb = (b as unknown as Record<string, unknown>).avg_price as number ?? 0;
          return pb - pa;
        });
        break;
    }

    // Persona filter — combines `cuisine`, `dietary_options`, `features` as
    // the synthetic tag pool for matching against persona vocabularies.
    result = applyPersonaFilter(result, (r) => {
      const raw = r as unknown as Record<string, unknown>;
      const cuisineTags = (raw.cuisine_tags as string[] | null) ?? [];
      const dietary = (raw.dietary_options as string[] | null) ?? [];
      const features = r.features ?? [];
      return [...cuisineTags, ...dietary, ...features, r.cuisine].filter(Boolean) as string[];
    }, { strict: true });

    return result;
  }, [restaurants, searchQuery, filterValues, sortBy, applyPersonaFilter, selectedCuisine, cuisineList, selectedArea, districts]);

  const handleFilterChange = useCallback((values: FilterValues) => {
    setFilterValues(values);
  }, []);

  return (
    <MiniAppLayout
      title={isRu ? 'Рестораны' : 'Restaurants'}
      subtitle={error ? pickLang(language, { ru: 'Каталог недоступен', en: 'Catalogue unavailable', th: 'ไม่สามารถโหลดแคตตาล็อก' }) : isRu ? `Найдено: ${filteredAndSorted.length}` : `${filteredAndSorted.length} results`}
      fallbackPath="/"
      showSearch
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={isRu ? 'Поиск ресторанов...' : 'Search restaurants...'}
      showHero={false}
      categories={cuisines}
      selectedCategory={selectedCuisine}
      onCategoryChange={setSelectedCuisine}
      filterConfig={withGeoSection(withSectionOptions(restaurantFilterConfig, 'cuisine', cuisines.slice(1)))}
      filterValues={filterValues}
      onFilterChange={handleFilterChange}
      filterActiveCount={filterActiveCount}
      mapMarkers={vertRowsToMarkers(filteredAndSorted)}
      onMapMarkerSelect={(id) => navigate(`/restaurants/${id}`)}
      mapIconChar="🍴"
      resultsCount={filteredAndSorted.length}
      resultsLabel={isRu ? 'Рестораны' : 'Restaurants'}
      stickySubHeader={
        <div className="py-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
          {areas.map(a => (
            <button
              key={a.key}
              type="button"
              aria-pressed={selectedArea === a.key}
              onClick={() => setSelectedArea(selectedArea === a.key ? null : a.key)}
              className={cn(
                "flex-shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap",
                selectedArea === a.key
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-secondary text-foreground border-border hover:border-foreground/30"
              )}
            >
              <MapPin className="w-3 h-3" />
              {isRu ? a.labelRu : a.labelEn}
            </button>
          ))}
          <div className="w-px h-5 bg-border/60 flex-shrink-0 mx-1" />
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="flex-shrink-0 text-[11px] font-medium bg-secondary border border-border rounded-full px-2.5 py-1.5 outline-none cursor-pointer"
          >
            {SORT_OPTIONS.map(opt => (
              <option key={opt.id} value={opt.id}>
                {isRu ? opt.labelRu : opt.labelEn}
              </option>
            ))}
          </select>
        </div>
      }
    >
      <PersonaFilterChip className="mb-3" />
      {error ? (
        <div role="alert" className="space-y-3 border border-border p-6">
          <p>{pickLang(language, { ru: 'Не удалось загрузить рестораны.', en: 'Unable to load restaurants.', th: 'โหลดร้านอาหารไม่สำเร็จ' })}</p>
          <Button variant="outline" onClick={() => void refetch()}>{pickLang(language, { ru: 'Повторить', en: 'Try again', th: 'ลองอีกครั้ง' })}</Button>
        </div>
      ) : isLoading ? (
        <div className={MARKETPLACE_CARD_GRID}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title={isRu ? 'Ничего не найдено' : 'No restaurants found'}
          description={personaTags.length > 0
            ? pickLang(language, { ru: 'Нет ресторанов, подходящих под этот сценарий и остальные условия.', en: 'No restaurants match this scenario and your other selections.', th: 'ไม่มีร้านอาหารที่ตรงกับสถานการณ์และตัวเลือกอื่น ๆ ของคุณ' })
            : isRu ? 'Попробуйте изменить фильтры' : 'Try adjusting your filters'}
          action={personaTags.length > 0 ? <Button variant="outline" onClick={clearPersona}>{pickLang(language, { ru: 'Искать без сценария', en: 'Search without scenario', th: 'ค้นหาโดยไม่เลือกสถานการณ์' })}</Button> : undefined}
        />
      ) : (
        <div className={MARKETPLACE_CARD_GRID}>
          {filteredAndSorted.map(restaurant => (
            <CatalogCard key={restaurant.id} {...mapRestaurantToCatalogCard(restaurant, language, navigate)} />
          ))}
        </div>
      )}

      <CrossSellSection currentVertical="restaurants" className="mt-8" />
    </MiniAppLayout>
  );
}
