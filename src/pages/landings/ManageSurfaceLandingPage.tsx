import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { LandingLayout } from '@/components/miniapp/LandingLayout';
import { Building2, Calendar, Wrench, Receipt, Users, BarChart3, ClipboardCheck } from 'lucide-react';
import { LandingServiceChoices, LandingStatsRow } from '@/components/landings/LandingSections';
import { SEOHead } from '@/components/seo';
import { buildSurfaceSeo } from '@/lib/landings/surfaceLandingSeo';
import { APP_ROUTES } from '@/lib/config/routes';
import { getWhatsAppUrl } from '@/lib/config/contacts';

const SERVICES = [
  { icon: Calendar, labelEn: 'Calendar & channels', labelRu: 'Календарь и каналы', descEn: 'Airbnb, Booking, Agoda, single inbox', descRu: 'Airbnb, Booking, Agoda — один календарь', path: '/mc/calendar', color: 'primary' },
  { icon: Users, labelEn: 'Guest experience', labelRu: 'Гость и сервис', descEn: 'AI-chat RU/EN, lifecycle messaging', descRu: 'AI-чат RU/EN, lifecycle-рассылки', path: '/mc/messages', color: 'accent-cyan' },
  { icon: Wrench, labelEn: 'Cleaning & maintenance', labelRu: 'Уборка и техника', descEn: 'Auto-tasks, preventive schedule', descRu: 'Авто-задачи, профилактика', path: '/mc/operations', color: 'cluster-arrive' },
  { icon: Receipt, labelEn: 'Owner P&L', labelRu: 'Отчёт собственнику', descEn: 'Monthly statement, tax-ready', descRu: 'Ежемесячный отчёт, готовый для налогов', path: '/mc/financials', color: 'cluster-invest' },
  { icon: BarChart3, labelEn: 'Dynamic pricing', labelRu: 'Динамические цены', descEn: 'Season + override, channel sync', descRu: 'Сезон + ручное, синк по каналам', path: '/mc/rates', color: 'accent-amber' },
  { icon: ClipboardCheck, labelEn: 'Portfolio health', labelRu: 'Здоровье портфеля', descEn: '8 checks per property, 0-100%', descRu: '8 проверок по объекту, 0–100%', path: '/mc/performance', color: 'cluster-manage' },
];

const STATS = [
  { numRu: 'Объекты', numEn: 'Properties', labelEn: 'Confirmed workspace access', labelRu: 'Подтверждённый доступ' },
  { numRu: 'Задачи', numEn: 'Tasks', labelEn: 'Daily management', labelRu: 'Ежедневное управление' },
  { numRu: 'Условия', numEn: 'Terms', labelEn: 'Agreed for your property', labelRu: 'Согласуются для объекта' },
];

export default function ManageSurfaceLandingPage() {
  const { language } = useLanguage();
  const t = language === 'ru';
  const navigate = useNavigate();
  const whatsappUrl = getWhatsAppUrl(t ? 'Здравствуйте! Хочу обсудить управление недвижимостью' : 'Hello! I want to discuss property management');

  const seo = buildSurfaceSeo('manage', t ? 'ru' : 'en');

  return (
    <>
      <SEOHead title={seo.title} description={seo.description} url={seo.url} jsonLd={seo.jsonLd} />
      <LandingLayout
        icon={Building2}
        title={t ? 'Управление недвижимостью' : 'Manage your property'}
        subtitle={t ? 'PMS, channel manager, гости, уборка и отчёты — один продукт вместо пяти подрядчиков' : 'PMS, channel manager, guests, cleaning and reports, one product instead of five vendors'}
        gradient="from-cluster-manage via-primary to-accent"
        heroCta={{ label: t ? 'Завести объект' : 'Add a property', onClick: () => navigate('/owner/onboarding') }}
        whatsappUrl={whatsappUrl}
        whatsappLabel={t ? 'Поговорить с MC' : 'Talk to MC team'}
      >
        <div className="px-4 py-8 grid grid-cols-3 gap-3 max-w-lg mx-auto">
          <LandingStatsRow items={STATS} isRu={t} />
        </div>

        <div className="px-4 py-6 max-w-lg mx-auto space-y-3">
          <h2 className="text-xl font-bold font-display text-foreground mb-4 text-center">
            {t ? 'Что входит в управление' : 'What management covers'}
          </h2>
          <LandingServiceChoices items={SERVICES} isRu={t} onNavigate={navigate} />
        </div>

        <div className="px-4 py-10 text-center bg-muted/30">
          <p className="text-sm text-muted-foreground mb-2">{t ? 'Полное управление' : 'Full management'}</p>
          <p className="text-3xl font-bold font-display text-foreground tabular-nums">{t ? 'Индивидуальные условия' : 'Individual terms'}</p>
          <p className="text-xs text-muted-foreground mt-2 max-w-sm mx-auto">
            {t ? 'Обсудите задачи по вашему объекту. Состав услуг, стоимость и сроки согласуются отдельно; доступ к кабинету не означает заключения договора управления.' : 'Discuss what your property needs. Service scope, pricing and timing are agreed separately; workspace access does not establish a management agreement.'}
          </p>
        </div>
      </LandingLayout>
    </>
  );
}
