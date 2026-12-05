import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { LandingLayout } from '@/components/miniapp/LandingLayout';
import { Scale, Stamp, FileText, Building2, Heart, ShieldAlert, BookOpen } from 'lucide-react';
import { LandingServiceChoices, LandingStatsRow } from '@/components/landings/LandingSections';
import { SEOHead } from '@/components/seo';
import { buildSurfaceSeo } from '@/lib/landings/surfaceLandingSeo';
import { APP_ROUTES } from '@/lib/config/routes';
import { getWhatsAppUrl } from '@/lib/config/contacts';

const SERVICES = [
  { icon: Stamp, labelEn: 'Visa & immigration', labelRu: 'Виза и иммиграция', descEn: 'DTV, LTR, Education, Retirement, Elite', descRu: 'DTV, LTR, Education, Retirement, Elite', path: APP_ROUTES.VISA_IMMIGRATION, color: 'primary' },
  { icon: FileText, labelEn: 'Lawyer consultation', labelRu: 'Юридическая консультация', descEn: 'Discuss your question and the consultation terms', descRu: 'Обсудите ваш вопрос и условия консультации', path: APP_ROUTES.LEGAL, color: 'cluster-invest' },
  { icon: Building2, labelEn: 'Thai company setup', labelRu: 'Открытие тайской компании', descEn: 'Co Ltd, BOI, work permit', descRu: 'Co Ltd, BOI, work permit', path: `${APP_ROUTES.LEGAL}?topic=company`, color: 'accent-purple' },
  { icon: Heart, labelEn: 'Family law', labelRu: 'Семейное право', descEn: 'Marriage, divorce, child custody', descRu: 'Брак, развод, опека', path: `${APP_ROUTES.LEGAL}?topic=family`, color: 'destructive' },
  { icon: ShieldAlert, labelEn: 'Disputes & insurance', labelRu: 'Споры и страхование', descEn: 'Accident, contract breach, refunds', descRu: 'ДТП, нарушение договора, возвраты', path: `${APP_ROUTES.LEGAL}?topic=disputes`, color: 'accent-amber' },
  { icon: BookOpen, labelEn: 'Tax & accounting', labelRu: 'Налоги и бухгалтерия', descEn: 'Personal income tax, payroll, VAT', descRu: 'НДФЛ, зарплата, VAT', path: `${APP_ROUTES.LEGAL}?topic=tax`, color: 'cluster-manage' },
];

const STATS = [
  { numRu: 'Задача', numEn: 'Your need', labelEn: 'Describe your situation', labelRu: 'Опишите ситуацию' },
  { numRu: 'Документы', numEn: 'Documents', labelEn: 'Prepare the relevant details', labelRu: 'Подготовьте сведения' },
  { numRu: 'Условия', numEn: 'Terms', labelEn: 'Confirmed before work starts', labelRu: 'Согласуются до начала работы' },
];

export default function LegalSurfaceLandingPage() {
  const { language } = useLanguage();
  const t = language === 'ru';
  const navigate = useNavigate();
  const whatsappUrl = getWhatsAppUrl(t ? 'Здравствуйте! Нужна юридическая помощь на Пхукете' : 'Hello! I need legal help in Phuket');

  const seo = buildSurfaceSeo('legal', t ? 'ru' : 'en');

  return (
    <>
      <SEOHead title={seo.title} description={seo.description} url={seo.url} jsonLd={seo.jsonLd} />
      <LandingLayout
        icon={Scale}
        title={t ? 'Юридическая помощь' : 'Legal help'}
        subtitle={t ? 'Виза, компания, семья, споры и налоги — выберите тему и обсудите необходимые документы и условия помощи.' : 'Visa, company, family, disputes and tax — choose a topic and discuss the documents and support you need.'}
        gradient="from-cluster-legal via-primary to-accent"
        heroCta={{ label: t ? 'Подобрать визу' : 'Match a visa', onClick: () => navigate(APP_ROUTES.VISA_QUIZ) }}
        whatsappUrl={whatsappUrl}
        whatsappLabel={t ? 'Связаться с юристом' : 'Contact a lawyer'}
      >
        <div className="px-4 py-8 grid grid-cols-3 gap-3 max-w-lg mx-auto">
          <LandingStatsRow items={STATS} isRu={t} />
        </div>

        <div className="px-4 py-6 max-w-lg mx-auto space-y-3">
          <h2 className="text-xl font-bold font-display text-foreground mb-4 text-center">
            {t ? 'Шесть направлений' : 'Six legal tracks'}
          </h2>
          <LandingServiceChoices items={SERVICES} isRu={t} onNavigate={navigate} />
        </div>

        <div className="px-4 py-10 text-center bg-muted/30">
          <p className="text-sm text-muted-foreground mb-2">{t ? 'Первая консультация' : 'First consultation'}</p>
          <p className="text-3xl font-bold font-display text-foreground tabular-nums">{t ? 'Индивидуальные условия' : 'Individual terms'}</p>
          <p className="text-xs text-muted-foreground mt-2 max-w-sm mx-auto">
            {t ? 'Формат, стоимость, сроки и язык консультации нужно подтвердить для вашего вопроса до начала работы.' : 'Confirm the format, price, timing and consultation language for your question before work begins.'}
          </p>
        </div>
      </LandingLayout>
    </>
  );
}
