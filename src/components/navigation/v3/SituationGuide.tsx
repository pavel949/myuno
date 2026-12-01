/** Guided intro of a life situation: what it is about, what matters, and what usually comes next. */
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';
import { useLifeOSRoute } from '@/hooks/useLifeOSRoutes';
import { usePublicLifeSituations } from '@/hooks/usePublicLifeSituations';
import { buildSituationListUrl } from '@/lib/navigation/situationUrls';
import { cn } from '@/lib/utils';
import { LIFE_OS_SECTION_TITLE } from './LifeOsPageHeader';

export function SituationGuide({ situationId }: { situationId: string }) {
  const { language } = useLanguage();
  const isRu = language === 'ru';
  const { data: route } = useLifeOSRoute(situationId);
  const { data: publicSituations } = usePublicLifeSituations();
  if (!route) return null;

  const recognition = isRu ? route.recognition_ru : route.recognition_en;
  const reassurance = isRu ? route.reassurance_ru : route.reassurance_en;
  const whatMatters = (isRu ? route.what_matters_ru : route.what_matters_en) ?? [];
  const labels = (isRu ? route.next_routes_labels_ru : route.next_routes_labels_en) ?? [];
  // "What next" offers only situations listed to visitors; a hidden one would be a dead end.
  const next = (route.next_routes ?? []).flatMap((code, index) => {
    const situation = publicSituations?.find(item => item.code === code);
    return situation ? [{ code, label: labels[index] || (isRu ? situation.title_ru : situation.title_en) }] : [];
  });
  if (!recognition && !reassurance && whatMatters.length === 0 && next.length === 0) return null;

  return (
    <section className="mb-10 rounded-[var(--bible-radius-card)] border border-border bg-card p-5 md:p-6" aria-labelledby="situation-guide-title">
      <h2 id="situation-guide-title" className={cn(LIFE_OS_SECTION_TITLE, 'mb-3')}>
        {pickLang(language, { ru: 'Коротко о главном', en: 'In short', th: 'สรุปสั้น ๆ' })}
      </h2>
      {recognition && <p className="text-foreground">{recognition}</p>}
      {reassurance && <p className="mt-2 text-sm text-muted-foreground">{reassurance}</p>}
      {whatMatters.length > 0 && <>
        <h3 className="mt-5 text-sm font-semibold text-foreground">{pickLang(language, { ru: 'Что важно', en: 'What matters', th: 'สิ่งสำคัญ' })}</h3>
        <ul className="mt-2 space-y-2">
          {whatMatters.map(item => (
            <li key={item} className="flex items-start gap-2 text-sm text-foreground">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.75} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </>}
      {next.length > 0 && <>
        <h3 className="mt-5 text-sm font-semibold text-foreground">{pickLang(language, { ru: 'Что может понадобиться дальше', en: 'What you may need next', th: 'สิ่งที่อาจต้องใช้ต่อไป' })}</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {next.map(item => (
            <li key={item.code}>
              <Link to={buildSituationListUrl(item.code)} className="ds-focus inline-flex min-h-11 items-center gap-1.5 border border-border bg-background px-3 text-sm hover:border-primary/40">
                {item.label}
                <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </>}
    </section>
  );
}
