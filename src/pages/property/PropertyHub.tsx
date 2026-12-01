import '@/styles/public-commerce.css';
/**
 * PropertyHub — Unified entry for property vertical
 * Nested routes via Outlet. Catalog + tabs live on /property/browse.
 */

import React, { useEffect, useRef } from 'react';
import { propertySearchHref, readPropertySearchQuery } from '@/lib/propertySearchQuery';
import { useNavigate, useLocation, Outlet, Link } from 'react-router-dom';
import {
  CalendarClock,
  CalendarRange,
  ShoppingCart,
  Building2,
  User,
  ArrowRightLeft,
  Map,
  GitCompare,
  Users,
  Briefcase,
  Trees,
  Hotel,
  Zap,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useUserPersonas, type UserPersona } from '@/hooks/useUserPersonas';
import { CompareProvider } from '@/components/property/PropertyCompare';
import { cn } from '@/lib/utils';
import { APP_ROUTES } from '@/lib/config/routes';
import { AppLayout } from '@/components/layout/AppLayout';
import { PUBLIC_CONTENT_LAYOUT } from '@/design-system/ecosystemLayout';
import { propertyMarket, type PropertyMarket } from '@/lib/real-estate/propertyMarkets';

interface TabConfig {
  id: string;
  labelEn: string;
  labelRu: string;
  labelTh?: string;
  icon: React.ElementType;
  path: string;
  /** The marketplace whose menu lists this section; none for cross-market entries. */
  market?: PropertyMarket;
  authOnly?: boolean;
  /** When set, tab visible only if user has at least one of these personas */
  personaGated?: UserPersona[];
}

const TABS: TabConfig[] = [
  {
    id: 'rent_short',
    market: 'rent',
    labelEn: 'Nightly',
    labelRu: 'Посуточно',
    labelTh: 'รายคืน',
    icon: CalendarClock,
    path: `${APP_ROUTES.PROPERTY_BROWSE}?mode=rent&tenancy=short`,
  },
  {
    id: 'rent_medium',
    market: 'rent',
    labelEn: 'Monthly',
    labelRu: 'Помесячно',
    labelTh: 'รายเดือน',
    icon: CalendarRange,
    path: `${APP_ROUTES.PROPERTY_BROWSE}?mode=rent&tenancy=medium`,
  },
  {
    id: 'rent_long',
    market: 'rent',
    labelEn: 'Yearly',
    labelRu: 'На год',
    labelTh: 'ระยะยาว',
    icon: CalendarRange,
    path: `${APP_ROUTES.PROPERTY_BROWSE}?mode=rent&tenancy=long`,
  },
  {
    id: 'buy',
    market: 'buy',
    labelEn: 'All listings',
    labelRu: 'Все предложения',
    labelTh: 'ซื้อ',
    icon: ShoppingCart,
    path: `${APP_ROUTES.PROPERTY_BROWSE}?mode=buy`,
  },
  {
    id: 'resale',
    market: 'buy',
    labelEn: 'Resale',
    labelRu: 'Вторичная',
    labelTh: 'มือสอง',
    icon: ArrowRightLeft,
    path: APP_ROUTES.RESALE,
  },
  {
    id: 'newbuild',
    market: 'buy',
    labelEn: 'New projects',
    labelRu: 'Новостройки',
    labelTh: 'โครงการใหม่',
    icon: Building2,
    path: APP_ROUTES.OFFPLAN,
  },
  {
    id: 'quick_sale',
    market: 'buy',
    labelEn: 'Quick Sale',
    labelRu: 'Срочная продажа',
    labelTh: 'ขายด่วน',
    icon: Zap,
    path: `${APP_ROUTES.PROPERTY_BROWSE}?mode=buy&intent=quick_sale`,
    personaGated: ['investor', 'business'],
  },
  {
    id: 'commercial',
    market: 'buy',
    labelEn: 'Commercial',
    labelRu: 'Коммерческая',
    labelTh: 'เชิงพาณิชย์',
    icon: Briefcase,
    path: APP_ROUTES.COMMERCIAL,
    personaGated: ['business', 'investor'],
  },
  {
    id: 'hotels',
    market: 'buy',
    labelEn: 'Hotels',
    labelRu: 'Отели',
    labelTh: 'โรงแรม',
    icon: Hotel,
    path: APP_ROUTES.HOTELS,
    personaGated: ['business', 'investor'],
  },
  {
    id: 'land',
    market: 'buy',
    labelEn: 'Land',
    labelRu: 'Земля',
    labelTh: 'ที่ดิน',
    icon: Trees,
    path: APP_ROUTES.LAND,
    personaGated: ['business', 'investor'],
  },
  {
    id: 'my',
    labelEn: 'My',
    labelRu: 'Мои',
    labelTh: 'ของฉัน',
    icon: User,
    path: '/property/my',
    authOnly: true,
  },
];

function getActiveTab(pathname: string, search: string): string {
  if (pathname.startsWith('/property/my')) return 'my';
  if (pathname.startsWith(APP_ROUTES.INVEST)) return 'my';
  if (pathname.startsWith(APP_ROUTES.HOTELS)) return 'hotels';
  if (pathname.startsWith(APP_ROUTES.COMMERCIAL)) return 'commercial';
  if (pathname.startsWith(APP_ROUTES.LAND)) return 'land';
  if (pathname.startsWith(APP_ROUTES.RESALE)) return 'resale';
  if (pathname.startsWith(APP_ROUTES.OFFPLAN) || pathname.startsWith(APP_ROUTES.DEVELOPERS) || pathname.startsWith(APP_ROUTES.COMPLEXES)) {
    return 'newbuild';
  }

  const isBrowse =
    pathname === APP_ROUTES.PROPERTY_BROWSE ||
    pathname === `${APP_ROUTES.PROPERTY}/` + 'browse';
  const isLegacyPropertySearch =
    pathname === APP_ROUTES.PROPERTY ||
    pathname.startsWith(APP_ROUTES.PROPERTY_SEARCH) ||
    pathname.startsWith(APP_ROUTES.PROPERTY_MAP) ||
    pathname.startsWith(APP_ROUTES.PROPERTY_CONSULTATION);

  if (isBrowse || isLegacyPropertySearch || pathname.startsWith('/property/complex/')) {
    const params = new URLSearchParams(search);
    if (!readPropertySearchQuery(params).hasIntent) return 'catalogue';
    if (params.get('mode') === 'buy') return 'buy';
    if (params.get('tenancy') === 'long') return 'rent_long';
    if (params.get('tenancy') === 'medium') return 'rent_medium';
    return 'rent_short';
  }

  return 'rent_short';
}

/** Quick links for off-plan catalog + newbuilds-themed tools (map, compare, developers). */
export function OffplanHubToolsStrip() {
  const location = useLocation();
  const { language } = useLanguage();
  const isRu = language === 'ru';
  const p = location.pathname;
  const show =
    p.startsWith(APP_ROUTES.OFFPLAN) ||
    p.startsWith(APP_ROUTES.DEVELOPERS) ||
    p.startsWith(APP_ROUTES.COMPLEXES);

  if (!show || p === APP_ROUTES.OFFPLAN || p === `${APP_ROUTES.OFFPLAN}/`) return null;

  const links = [
    { to: APP_ROUTES.OFFPLAN_SEARCH, labelRu: 'Каталог', labelEn: 'Catalog' },
    { to: APP_ROUTES.NEWBUILDS_MAP, labelRu: 'Карта', labelEn: 'Map' },
    { to: APP_ROUTES.NEWBUILDS_COMPARE, labelRu: 'Сравнение', labelEn: 'Compare' },
    { to: APP_ROUTES.DEVELOPERS, labelRu: 'Застройщики', labelEn: 'Developers' },
  ];

  return (
    <div className="property-hub-tools flex flex-wrap gap-2 px-4 py-2 bg-muted/30 border-b border-border/40 text-xs">
      {links.map((item) => {
        const active =
          item.to === APP_ROUTES.OFFPLAN_SEARCH
            ? p === APP_ROUTES.OFFPLAN_SEARCH || p.startsWith(`${APP_ROUTES.OFFPLAN}/`)
            : p === item.to || p.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {item.to === APP_ROUTES.NEWBUILDS_MAP && <Map className="w-3.5 h-3.5" />}
            {item.to === APP_ROUTES.NEWBUILDS_COMPARE && <GitCompare className="w-3.5 h-3.5" />}
            {item.to === APP_ROUTES.DEVELOPERS && <Users className="w-3.5 h-3.5" />}
            {item.to === APP_ROUTES.OFFPLAN_SEARCH && <Building2 className="w-3.5 h-3.5" />}
            {isRu ? item.labelRu : item.labelEn}
          </Link>
        );
      })}
    </div>
  );
}

export function PropertyHubTabs() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { personas } = useUserPersonas();
  const isRu = language === 'ru';
  const activeTab = getActiveTab(location.pathname, location.search);
  const tabsRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const tabs = tabsRef.current;
    const active = activeTabRef.current;
    if (!tabs || !active) return;
    const frame = tabs.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    // Reveal only the horizontal menu position; never move restored page scroll.
    if (item.left < frame.left) tabs.scrollLeft += item.left - frame.left - 8;
    else if (item.right > frame.right) tabs.scrollLeft += item.right - frame.right + 8;
  }, [activeTab, location.pathname]);

  const isDetailPage =
    /^\/property\/[a-f0-9-]{36}/.test(location.pathname) ||
    /^\/property\/(offplan|resale|developers|invest|commercial|land|hotels)\/[a-f0-9-]{36}\/?$/.test(location.pathname) ||
    /^\/property\/project\//.test(location.pathname) ||
    /^\/property\/deposit-success/.test(location.pathname);

  if (isDetailPage) return null;

  const resolved = propertyMarket(location.pathname, location.search);
  const market: PropertyMarket | null = resolved === 'rent' || resolved === 'buy' ? resolved : null;
  const openMarket = (target: PropertyMarket) => {
    if (target === market) return;
    if (target === 'rent') { navigate(APP_ROUTES.PROPERTY_RENT); return; }
    // Moving to Buy keeps area, type and text criteria; stay-only criteria are dropped by normalization.
    const params = new URLSearchParams(location.search);
    ['intent', 'quick', 'tenancy'].forEach(key => params.delete(key));
    params.set('mode', 'buy');
    navigate(`${propertySearchHref(params.toString())}${location.hash}`, { state: location.state });
  };

  const visibleTabs = TABS.filter(
    (tab) =>
      (!tab.market || tab.market === market) &&
      (!tab.authOnly || user) &&
      (!tab.personaGated || tab.id === activeTab || tab.personaGated.some((p) => personas.includes(p))),
  );

  return (
    <div ref={tabsRef} className="property-hub-tabs flex items-center gap-2 overflow-x-auto scrollbar-hide px-3 py-2 bg-background border-b border-border/50" role="group" aria-label={isRu ? 'Разделы недвижимости' : language === 'th' ? 'หมวดหมู่อสังหาริมทรัพย์' : 'Property sections'}>
      <div className="flex shrink-0 border border-border" role="group" aria-label={isRu ? 'Аренда или покупка' : language === 'th' ? 'เช่าหรือซื้อ' : 'Rent or buy'}>
        {(['rent', 'buy'] as const).map(target => (
          <button
            key={target}
            type="button"
            aria-pressed={market === target}
            onClick={() => openMarket(target)}
            className={cn(
              'min-h-11 px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              market === target ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground hover:bg-muted',
            )}
          >
            {target === 'rent'
              ? (isRu ? 'Аренда' : language === 'th' ? 'เช่า' : 'Rent')
              : (isRu ? 'Покупка' : language === 'th' ? 'ซื้อ' : 'Buy')}
          </button>
        ))}
      </div>
      {visibleTabs.length > 0 && <span className="h-6 w-px shrink-0 bg-border" aria-hidden="true" />}
      {visibleTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const isPro = !!tab.personaGated;
        return (
          <button
            key={tab.id}
            type="button"
            ref={isActive ? activeTabRef : undefined}
            aria-pressed={isActive}
            onClick={() => {
              if (tab.path.startsWith(`${APP_ROUTES.PROPERTY_BROWSE}?`)) {
                const target = new URLSearchParams(tab.path.split('?')[1]);
                const params = new URLSearchParams(location.search);
                // Explicit tab choice replaces mode/intent, but keeps the user's criteria.
                params.delete('intent');
                params.delete('quick');
                target.forEach((value, key) => params.set(key, value));
                navigate(`${propertySearchHref(params.toString())}${location.hash}`, { state: location.state });
              } else navigate(tab.path);
            }}
            className={cn(
              'shrink-0 inline-flex min-h-11 items-center gap-1.5 border px-3 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isActive
                ? 'border-primary/30 bg-primary/15 text-primary'
                : 'border-border bg-secondary text-foreground hover:border-primary/40'
            )}
          >
            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">{isRu ? tab.labelRu : language === 'th' ? tab.labelTh ?? tab.labelEn : tab.labelEn}</span>
            {isPro && (
              <span
                className={cn(
                  'ml-0.5 inline-flex items-center rounded-full px-1.5 py-0 text-[9px] font-semibold tracking-wide uppercase leading-tight',
                  'bg-accent/15 text-accent'
                )}
              >
                Pro
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function PropertyHub() {
  const location = useLocation();
  const { language } = useLanguage();
  const isRu = language === 'ru';
  const p = location.pathname;
  const n = (en: string, ru: string) => (isRu ? ru : en);

  /** PropertyIndex embeds tabs; landing has its own layout */
  const hideOuterTabs =
    p === APP_ROUTES.OFFPLAN ||
    p === `${APP_ROUTES.OFFPLAN}/` ||
    p === APP_ROUTES.PROPERTY_RENT ||
    p === `${APP_ROUTES.PROPERTY_RENT}/` ||
    p === APP_ROUTES.PROPERTY ||
    p === `${APP_ROUTES.PROPERTY}/` ||
    p === APP_ROUTES.PROPERTY_BROWSE ||
    p === `${APP_ROUTES.PROPERTY_BROWSE}/`;

  /**
   * Single AppLayout/NavShell for the whole /property/* tree. Nested AppLayout
   * in child routes was rendering a second SideRail (duplicate left chrome).
   * Public browse/search keep the shared header; local search bars stick beneath it.
   * /property/my retains its private immersive layout.
   */
  const hideGlobalTopBar =
    p.startsWith('/property/my');

  let title: string | undefined;
  if (!hideGlobalTopBar) {
    if (p === APP_ROUTES.PROPERTY || p === `${APP_ROUTES.PROPERTY}/`) {
      title = n('Property', 'Недвижимость');
    } else if (p === APP_ROUTES.OFFPLAN || p === `${APP_ROUTES.OFFPLAN}/`) {
      title = n('Phuket New Developments', 'Новостройки Пхукета');
    } else if (p === APP_ROUTES.DEVELOPERS || p === `${APP_ROUTES.DEVELOPERS}/`) {
      title = n('Developers', 'Застройщики');
    } else if (p === APP_ROUTES.RESALE || p === `${APP_ROUTES.RESALE}/`) {
      title = n('Resale', 'Вторичка');
    } else if (
      p === APP_ROUTES.COMMERCIAL ||
      p === `${APP_ROUTES.COMMERCIAL}/` ||
      p === APP_ROUTES.COMMERCIAL_BROWSE
    ) {
      title = n('Commercial', 'Коммерция');
    } else if (p === APP_ROUTES.LAND || p === `${APP_ROUTES.LAND}/` || p === APP_ROUTES.LAND_BROWSE) {
      title = n('Land', 'Земля');
    } else if (p === APP_ROUTES.HOTELS || p === `${APP_ROUTES.HOTELS}/`) {
      title = n('Hotels', 'Отели');
    } else if (p === APP_ROUTES.PROPERTY_MAP) {
      title = n('Map', 'Карта');
    } else if (p === APP_ROUTES.PROPERTY_CONSULTATION) {
      title = n('Consultation', 'Консультация');
    } else if (p === APP_ROUTES.PROPERTY_DEPOSIT_SUCCESS) {
      title = n('Booking', 'Бронирование');
    }
  }

  const widePublicJourney = p === APP_ROUTES.PROPERTY_SEARCH || p === `${APP_ROUTES.PROPERTY_SEARCH}/` || p === APP_ROUTES.OFFPLAN || p.startsWith(`${APP_ROUTES.OFFPLAN}/`) || p.startsWith('/property/complex/');

  const isRentalLanding = p === APP_ROUTES.PROPERTY_RENT || p === `${APP_ROUTES.PROPERTY_RENT}/`;
  const showBottomNav = !(
    p === APP_ROUTES.PROPERTY_DEPOSIT_SUCCESS ||
    p.includes('/inquiry') ||
    p.includes('/manual-payment')
  );

  return (
    <AppLayout
      title={title}
      showHeader={!hideGlobalTopBar}
      showBottomNav={showBottomNav}
      usePageContainer={!widePublicJourney && !isRentalLanding}
    >
      <CompareProvider>
        <div className={isRentalLanding ? PUBLIC_CONTENT_LAYOUT.catalogue : widePublicJourney ? "public-property-journey" : undefined}>
        {!hideOuterTabs && p !== APP_ROUTES.PROPERTY_SEARCH && <PropertyHubTabs />}
        <OffplanHubToolsStrip />
        <Outlet />
        </div>
      </CompareProvider>
    </AppLayout>
  );
}
