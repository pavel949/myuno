import { CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang, type LangValues } from '@/lib/i18n/pickLang';
import { APP_ROUTES as R } from '@/lib/config/routes';
import { bangkokTodayISO } from '@/lib/hotelDates';
import { complexMediaUrl } from '@/lib/real-estate/complexMedia';
import { useEvents } from '@/hooks/useEvents';
import { HomeGallery } from './HomeGallery';
import { CatalogState } from './HomeCatalogGalleries';

export function HomeEventsPreview() {
  const { language } = useLanguage();
  const t = (v: LangValues) => pickLang(language, v);
  const today = bangkokTodayISO();
  const { events, isLoading, error, refetch } = useEvents({ fromDate: today, limit: 12 });
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const rows = events.filter(event => event.is_active && event.event_date && event.event_date.slice(0, 10) >= today && (event.title_en || event.title_ru)).slice(0, 6);
  const title = t({ ru: 'Афиша Пхукета', en: 'Happening in Phuket', th: 'กิจกรรมในภูเก็ต' });
  const state = isLoading || error || !rows.length ? <CatalogState loading={isLoading} error={Boolean(error)} retry={refetch}
    empty={{ ru: 'Пока нет ближайших событий.', en: 'No upcoming events in this preview.', th: 'ยังไม่มีกิจกรรมที่จะมาถึงในรายการนี้' }} /> : undefined;

  return <HomeGallery id="home-events-title" className="home-catalog home-events" title={title}
    href={R.EVENTS} linkLabel={t({ ru: 'Вся афиша', en: 'All events', th: 'กิจกรรมทั้งหมด' })} state={state}>
    {rows.map(event => {
      const name = (language === 'ru' ? event.title_ru : event.title_en) || event.title_en || event.title_ru;
      const media = [event.cover_image, ...(event.images ?? [])].map(complexMediaUrl).find(url => url && !failed.has(url));
      const date = new Date(event.event_date!.slice(0, 10) + 'T12:00:00+07:00');
      const day = Number.isNaN(date.getTime()) ? event.event_date : new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : language === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'Asia/Bangkok' }).format(date);
      return <article key={event.id} className="home-catalog-card"><Link to={R.EVENT_DETAIL(event.id)} className="ds-focus">
        {media && <div className="home-catalog-photo"><img src={media} alt="" loading="lazy" decoding="async" width="600" height="400" onError={() => setFailed(previous => new Set(previous).add(media))} /></div>}
        <div className="home-catalog-copy">
          <p className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="size-4 shrink-0" aria-hidden="true" />{day}</p>
          <h3>{name}</h3>
          {(language === 'ru' ? event.location_ru || event.location_name : event.location_name) && <p>{language === 'ru' ? event.location_ru || event.location_name : event.location_name}</p>}
        </div>
      </Link></article>;
    })}
  </HomeGallery>;
}
