/**
 * EducationIndex — MiniAppLayout + CatalogCard
 */
import { useMemo } from 'react';
import { useUrlFilterState } from '@/hooks/useUrlFilterState';
import { useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useEducationProviders } from '@/hooks/useEducation';
import { MiniAppLayout } from '@/components/miniapp/MiniAppLayout';
import { MARKETPLACE_CARD_GRID } from '@/design-system/ecosystemLayout';
import { CatalogCard } from '@/components/miniapp/CatalogCard';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/uno/EmptyState';
import { mapEducationToCatalogCard } from '@/lib/adapters/catalogCardAdapters';

const CATEGORIES = [
  { id: 'all', labelEn: 'All', labelRu: 'Все' },
  { id: 'tutor', labelEn: 'Tutors', labelRu: 'Репетиторы' },
  { id: 'school', labelEn: 'Schools', labelRu: 'Школы' },
];

export default function EducationIndex() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  // Category and search live in the address so Back and shared links restore them.
  const { search, category: requestedCategory, setSearch, setCategory: setSelectedCategory } = useUrlFilterState();
  const selectedCategory = CATEGORIES.some(item => item.id === requestedCategory) ? requestedCategory : 'all';
  const isRu = language === 'ru';

  const { providers: allProviders, isLoading } = useEducationProviders(selectedCategory === 'all' ? undefined : selectedCategory);
  const providers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return allProviders;
    return allProviders.filter(provider => [provider.name_ru, provider.name_en].some(name => name?.toLowerCase().includes(query)));
  }, [allProviders, search]);

  return (
    <MiniAppLayout
      title={isRu ? 'Образование' : 'Education'}
      subtitle={isRu ? `Найдено: ${providers.length}` : `${providers.length} results`}
      fallbackPath="/discover"
      categories={CATEGORIES}
      selectedCategory={selectedCategory}
      onCategoryChange={setSelectedCategory}
      showHero={false}
      showSearch
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder={isRu ? 'Школа или преподаватель…' : 'School or tutor…'}
      showFilter={false}
      catalogIntro={{
        title: isRu ? 'Школы и преподаватели' : 'Schools and tutors',
        description: isRu
          ? 'Международные школы, курсы и частные преподаватели. Стоимость занятия указана в карточке.'
          : 'International schools, courses and private tutors. The lesson price is shown on each card.',
      }}
    >
      {isLoading ? (
        <div className={MARKETPLACE_CARD_GRID}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : providers.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={isRu ? 'Провайдеры не найдены' : 'No providers found'}
          description={isRu ? 'Измените запрос или выберите другую категорию' : 'Change your search or choose another category'}
        />
      ) : (
        <div className={MARKETPLACE_CARD_GRID}>
          {providers.map(provider => (
            <CatalogCard key={provider.id} {...mapEducationToCatalogCard(provider, language, navigate)} />
          ))}
        </div>
      )}
    </MiniAppLayout>
  );
}
