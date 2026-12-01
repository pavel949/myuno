import { useDistricts } from '@/hooks/useDistricts';
import { districtLabel } from '@/lib/taxonomies/districts';
import '@/styles/marketplace-unity.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ImageOff, MapPin, Flower2, PlaneLanding, CarFront, House, Sailboat } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang, type LangValues } from '@/lib/i18n/pickLang';
import { useExperiences } from '@/hooks/useExperiences';
import { complexMediaUrl } from '@/lib/real-estate/complexMedia';
import { APP_ROUTES as R } from '@/lib/config/routes';
import { HomeGallery } from './HomeGallery';
import { useCatalogFromDB } from '@/lib/catalog/useCatalogFromDB';
import { homeServiceCategories } from './homeServiceCategories';
import { HomeDiscoveryPaths } from './HomeDiscoveryPaths';

export function CatalogState({
  loading,
  error,
  empty,
  retry,
  label,
}: {
  loading: boolean;
  error: boolean;
  empty: LangValues;
  retry: () => unknown;
  label?: string;
}) {
  const { language } = useLanguage();
  const t = (value: LangValues) => pickLang(language, value);
  return (
    <div className="home-catalog-state" role={error ? 'alert' : 'status'}>
      {label && <p className="home-catalog-state-label">{label}</p>}
      <p>
        {loading
          ? t({
              ru: 'Загружаем каталог…',
              en: 'Loading the catalog…',
              th: 'กำลังโหลดรายการ…',
            })
          : error
            ? t({
                ru: 'Не удалось загрузить каталог. Попробуйте ещё раз.',
                en: 'Could not load the catalog. Please try again.',
                th: 'โหลดรายการไม่สำเร็จ โปรดลองอีกครั้ง',
              })
            : t(empty)}
      </p>
      {error && (
        <button type="button" onClick={retry}>
          {t({ ru: 'Повторить', en: 'Try again', th: 'ลองอีกครั้ง' })}
        </button>
      )}
    </div>
  );
}

function CatalogPhoto({ image, alt, onUnavailable }: { image?: string | null; alt: string; onUnavailable?: (image: string) => void }) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const safe = complexMediaUrl(image);
  return (
    <div className="home-catalog-photo">
      {safe && failedImage !== safe ? (
        <img
          onError={() => { setFailedImage(safe); onUnavailable?.(safe); }}
          src={safe}
          alt={alt}
          loading="lazy"
          decoding="async"
          width="600"
          height="400"
        />
      ) : (
        <ImageOff size={28} aria-hidden="true" />
      )}
    </div>
  );
}

// Guide routes are verified navigation, not supply or photographic evidence.
// Project photos cannot establish what an entire neighborhood looks like.
// Which districts are featured is an editorial choice; their names come from the shared district list.
const FEATURED_AREA_SLUGS = ['laguna', 'kamala', 'surin', 'bang-tao'];

export function HomeLocationGallery() {
  const { language } = useLanguage();
  const t = (value: LangValues) => pickLang(language, value);
  const { districts } = useDistricts();
  const areas = FEATURED_AREA_SLUGS.flatMap(slug => districts.filter(district => district.key === slug));
  return <HomeGallery id="home-locations-title" className="home-locations" layout="tiles" title={t({ ru: 'Районы для жизни', en: 'Find your neighbourhood', th: 'ค้นหาย่านที่ใช่' })}
    href={R.AREA_INDEX} linkLabel={t({ ru: 'Все районы', en: 'All areas', th: 'ทุกย่าน' })}>
    {areas.map(area => <article className="home-tile" key={area.key}><Link className="ds-focus home-tile-link home-area-guide-link" to={R.AREA_DETAIL(area.key)}>
      <span className="home-tile-icon"><MapPin size={22} strokeWidth={1.7} aria-hidden="true" /></span>
      <h3>{districtLabel(area.key, districts, language)}</h3>
      <span className="home-tile-more">{t({ ru: 'О районе', en: 'Area guide', th: 'คู่มือย่าน' })}<ArrowRight size={16} aria-hidden="true" /></span>
    </Link></article>)}
  </HomeGallery>;
}

export function HomeExperienceGallery() {
  const { language } = useLanguage();
  const [failedMedia, setFailedMedia] = useState<Set<string>>(() => new Set());
  const t = (value: LangValues) => pickLang(language, value);
  const { experiences, isLoading, error, refetch } = useExperiences({
    // Sample beyond the first rail; keep the publication boundary unchanged.
    limit: 24,
    publishedOnly: true,
  });
  // Curated preview needs stored usable media; no invented image substitutes.
  const preview = experiences.flatMap(item => {
    const image = [item.cover_image, ...(item.images ?? [])].map(complexMediaUrl).find(image => image && !failedMedia.has(image));
    return image ? [{ item, image }] : [];
  }).slice(0, 12);
  const title = t({
    ru: 'Откройте Пхукет',
    en: 'Discover Phuket',
    th: 'ค้นพบภูเก็ต',
  });
  const state = isLoading || error || !preview.length ? (
    <>
      <CatalogState loading={isLoading} error={Boolean(error)} retry={refetch}
        empty={{ ru: 'Нет фотографий для этой подборки. Выберите формат отдыха в каталоге.', en: 'No photo preview to show. Choose an activity in the catalogue.', th: 'ยังไม่มีภาพตัวอย่าง เลือกกิจกรรมในรายการ' }} />
      {!isLoading && !error && <HomeDiscoveryPaths kind="experiences" />}
    </>
  ) : undefined;
  return <HomeGallery id="home-experiences-title" className="home-catalog home-experiences" title={title}
    href={R.EXPERIENCES} linkLabel={t({ ru: 'Все впечатления', en: 'All experiences', th: 'ประสบการณ์ทั้งหมด' })} state={state}>
    {preview.map(({ item, image }) => (
      <article className="home-catalog-card" key={item.id}>
        <Link to={R.EXPERIENCE_DETAIL(item.id)}>
          <CatalogPhoto image={image}
            alt={(language === 'ru' ? item.title_ru : item.title_en) || item.title_en || item.title_ru}
            onUnavailable={failed => setFailedMedia(previous => new Set(previous).add(failed))} />
          <div className="home-catalog-copy">
            <Compass size={18} aria-hidden="true" />
            <h3>{(language === 'ru' ? item.title_ru : item.title_en) || item.title_en || item.title_ru}</h3>
            {item.location_name && <p>{item.location_name}</p>}
            <span>{t({ ru: 'Программа', en: 'View experience', th: 'ดูรายละเอียด' })}<ArrowRight size={16} aria-hidden="true" /></span>
          </div>
        </Link>
      </article>
    ))}
  </HomeGallery>;
}

/** Category tiles share one icon treatment: navigation only, never photographic evidence of supply. */
function serviceIcon(categoryId: string, categoryPath: string) {
  if (categoryId === 'flowers') return Flower2;
  if (categoryId === 'arrival') return PlaneLanding;
  if (categoryId === 'vehicle') return CarFront;
  if (categoryId === 'home') return House;
  return categoryPath === R.YACHTS ? Sailboat : Compass;
}

export function HomeServiceGallery() {
  const { language } = useLanguage();
  const t = (value: LangValues) => pickLang(language, value);
  const catalog = useCatalogFromDB();
  // The shared catalog's static fallback is useful for app navigation, but is
  // not evidence of a live category. Keep loading/error/empty explicit here.
  const categories = catalog.isFromDB ? homeServiceCategories(catalog.categories) : [];
  const title = t({ ru: 'Сервисы на каждый день', en: 'Life made easier', th: 'ชีวิตที่ง่ายขึ้น' });
  // Static taxonomy fallback is never promoted to published supply.

  return <><HomeGallery id="home-services-title" className="home-services" layout="tiles" title={title}
    href={R.GOAL_SERVICES} linkLabel={t({ ru: 'Все категории', en: 'All categories', th: 'ทุกหมวดหมู่' })}
    state={!catalog.isLoading && !catalog.error && !categories.length ? <p className="home-catalog-state">{t({ ru: 'Подборка появится после публикации категорий. Полный каталог доступен по ссылке.', en: 'The preview will appear when categories are published. Explore the full catalogue using the link.', th: 'ตัวอย่างจะแสดงเมื่อเผยแพร่หมวดหมู่ ดูรายการทั้งหมดได้จากลิงก์' })}</p> : catalog.isLoading || catalog.error ? <CatalogState loading={catalog.isLoading} error={Boolean(catalog.error)} retry={catalog.refetch}
      empty={{ ru: 'Нет категорий для просмотра', en: 'No categories to explore', th: 'ยังไม่มีหมวดหมู่' }} /> : undefined}>
      {categories.map(category => { const Icon = serviceIcon(category.id, category.path); return <article className="home-tile" key={category.id}>
        <Link className="ds-focus home-tile-link" to={category.path}>
          <span className="home-tile-icon"><Icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>
          <h3>{pickLang(language, { ru: category.labelRu, en: category.labelEn, th: category.labelTh })}</h3>
          <p>{t(category.benefit)}</p>
          <span className="home-tile-more">{t({ ru: 'Подробнее', en: 'View', th: 'ดูเพิ่มเติม' })}<ArrowRight size={16} aria-hidden="true" /></span>
        </Link>
        {category.secondary && <Link className="ds-focus home-tile-secondary" to={category.secondary.path}>{pickLang(language, category.secondary.label)}<ArrowRight size={16} aria-hidden="true" /></Link>}
      </article>; })}
  </HomeGallery>
    {(!categories.some(category => category.path === R.FLOWERS) || !categories.some(category => category.path === R.YACHTS)) && <nav className="home-container home-category-navigation" aria-label={t({ ru: 'Каталоги цветов и яхт', en: 'Flower and yacht catalogues', th: 'หมวดหมู่ดอกไม้และเรือยอชต์' })}>
      {!categories.some(category => category.path === R.FLOWERS) && <Link className="home-text-link" to={R.FLOWERS}>{t({ ru: 'Каталог цветов', en: 'Flower catalogue', th: 'หมวดหมู่ดอกไม้' })}<ArrowRight size={16} aria-hidden="true" /></Link>}
      {!categories.some(category => category.path === R.YACHTS) && <Link className="home-text-link" to={R.YACHTS}>{t({ ru: 'Каталог яхт', en: 'Yacht catalogue', th: 'หมวดหมู่เรือยอชต์' })}<ArrowRight size={16} aria-hidden="true" /></Link>}
    </nav>}
  </>;
}
