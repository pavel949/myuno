/** Cinematic public front door. Existing authenticated workspace stays in HomeRouter. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LifeBuoy } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang, type LangValues } from '@/lib/i18n/pickLang';
import { APP_ROUTES as R } from '@/lib/config/routes';
import { BottomBar } from '@/components/nav/BottomBar';
import { ConsumerTopBar } from '@/components/nav/ConsumerTopBar';
import { SEOHead } from '@/components/seo/SEOHead';
import { FooterSocialLinks } from '@/components/layout/FooterSocialLinks';
import { PublicFooterDirectory } from '@/components/layout/PublicFooterDirectory';
import { BrandWordmark } from '@/components/uno/BrandWordmark';
import { LegalCopyright } from '@/components/legal/LegalEntityInfo';
import { ConciergeHelpSheet } from '@/components/concierge/ConciergeHelpSheet';
import { HomeHousingPreview, HomeNewbuildsPreview, HomeSalePreview } from '@/components/home/HomeDiscoveryPreview';
import { HomeExperienceGallery, HomeLocationGallery, HomeServiceGallery } from '@/components/home/HomeCatalogGalleries';
import { HomeAudienceGrid, HomeTrustBar } from '@/components/home/HomeAudienceGrid';
import { HomeDiscoverySearch } from '@/components/home/HomeDiscoverySearch';
import { HomeUrgentHelp } from '@/components/home/HomeUrgentHelp';
import { HomeEventsPreview } from '@/components/home/HomeEventsPreview';
import { useFeatureFlag } from '@/hooks/useFeatureFlag';
import { homeCopy as copy } from '@/content/home/cinematicHome';
import hero from '@/assets/hero-phuket-coast-editorial.webp';
import '@/styles/cinematic-home.css';
import '@/styles/premium-public.css';
import '@/styles/homepage-refinement.css';
import '@/styles/home-reference.css';
import '@/styles/home-mobile-polish.css';

const publicNavigationRole = 'guest' as const;


export default function Landing() {
  const { language } = useLanguage();
  const t = (v: LangValues) => pickLang(language, v);
  const [requestOpen, setRequestOpen] = useState(false);
  // feature_flag:home_v2 also gates the signed-in dashboard in Index; guests read only this exact key.
  const homeV2 = useFeatureFlag('home_v2', false);

  return (
    <div className="cinematic-home premium-home home-refined home-editorial" data-testid="cinematic-home" data-home-variant={homeV2 ? 'v2' : 'classic'} data-home-visual="editorial-ds21-20261130">
      <SEOHead title={t({ ru: 'Жильё и услуги на Пхукете — myUNO', en: 'Phuket rentals, property, experiences & services | myUNO', th: 'บ้านและชีวิตของคุณในภูเก็ต — myUNO' })} description={t(copy.lead)} />
      <a href="#home-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[170] focus:bg-background focus:px-4 focus:py-3 focus:text-foreground focus:ring-2 focus:ring-ring" onClick={(event) => { event.preventDefault(); document.getElementById('home-main')?.focus(); }}>{t({ ru: 'Перейти к содержимому', en: 'Skip to content', th: 'ข้ามไปยังเนื้อหา' })}</a>
      <ConsumerTopBar />
      <main id="home-main" tabIndex={-1} className="outline-none">
      <section className="home-hero-section home-container" aria-labelledby="home-title">
        <div className="home-hero-banner">
          <img className="home-hero-banner-photo" src={hero} alt="" loading="eager" width="1672" height="941" />
          <div className="home-hero-copy">
            <h1 id="home-title">{t(copy.heroTitle)}</h1>
            <p>{t(copy.heroSubtitle)}</p>
          </div>
          <HomeUrgentHelp />
        </div>
      </section>
      <div className="home-hero-search home-container">
        <div className="home-reference-search">
          <HomeDiscoverySearch showGuestsInline progressive allowActivities />
        </div>
      </div>
      {/* The search already provides all four marketplace entry points. */}
      <HomeEventsPreview />
      <HomeHousingPreview />
      <HomeExperienceGallery />
      <HomeSalePreview />
      <HomeNewbuildsPreview />
      <HomeServiceGallery />
      <HomeLocationGallery />
      <section id="home-partners" className="home-partners-group scroll-mt-24" aria-labelledby="home-partners-title">
        <div className="home-container home-group-heading">
          <h2 id="home-partners-title">{t({ ru: 'Собственникам и партнёрам', en: 'For owners and partners', th: 'สำหรับเจ้าของและพาร์ทเนอร์' })}</h2>
        </div>
        <HomeAudienceGrid />
        <HomeTrustBar />
      </section>
      <section className="home-closing home-container"><h2>{t(copy.closing)}</h2><button type="button" className="home-text-link" onClick={() => setRequestOpen(true)}>{t(copy.contact)}<ArrowRight size={18} aria-hidden="true" /></button></section>
      </main>
      <footer className="myuno-public-footer">
        <div className="home-footer home-container">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <BrandWordmark as="static" tone="onNavy" />
            <FooterSocialLinks />
          </div>
          <PublicFooterDirectory />
          <Link className="ds-focus home-emergency" to={R.SOS}><LifeBuoy size={19} aria-hidden="true" />{t(copy.urgent)}</Link>
          <LegalCopyright />
        </div>
      </footer>
      <BottomBar role={publicNavigationRole} aria-label={t({ ru: 'Основная навигация', en: 'Main navigation', th: 'เมนูหลัก' })} />
      <ConciergeHelpSheet open={requestOpen} onOpenChange={setRequestOpen} topic="general" />
    </div>
  );
}
