import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, Building2, ChevronRight, ChevronDown, Plus, CalendarDays, ShoppingBag, HelpCircle, LogIn } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { pickLang } from '@/lib/i18n/pickLang';
import { APP_ROUTES as R, listingOfferHref } from '@/lib/config/routes';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { prefetchRoute } from '@/lib/prefetchRoute';
import { GlobalPreferencesControls } from '@/components/uno/GlobalPreferencesControls';
import { BrandWordmark } from '@/components/uno/BrandWordmark';
import { DeferredUserAvatarMenu as UserAvatarMenu } from '@/components/layout/DeferredUserAvatarMenu';
import { GUEST_TOP_NAV, getActiveGuestTopNavItem } from '@/lib/nav/navigationModel';
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { MiniCart } from '@/components/market/MiniCart';
import { buildAuthPath } from '@/lib/auth/redirectToAuth';
import { publicContentFrame, PUBLIC_CONTENT_WIDTH } from '@/design-system/ecosystemLayout';

/** One public navigation, shared by the homepage and consumer route shells. */
export function ConsumerHeader({ overlay = false, onSearch, headerActions }: { overlay?: boolean; onSearch?: (origin?: HTMLElement) => void; headerActions?: ReactNode }) {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const openingSearchFromMenu = useRef(false);
  useLayoutEffect(() => {
    const header = headerRef.current;
    const canvas = header?.closest<HTMLElement>('[data-canvas]');
    if (!header || !canvas) return;
    const property = '--consumer-header-height';
    const previous = canvas.style.getPropertyValue(property);
    const priority = canvas.style.getPropertyPriority(property);
    const measure = () => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      if (height > 0) canvas.style.setProperty(property, `${height}px`);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(header);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      if (previous) canvas.style.setProperty(property, previous, priority);
      else canvas.style.removeProperty(property);
    };
  }, []);
  const t = (ru: string, en: string, th: string) => pickLang(language, { ru, en, th });
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname, search, hash]);
  const frame = publicContentFrame(pathname);
  const signInPath = buildAuthPath({ from: `${pathname}${search}${hash}` });
  const activeDestination = getActiveGuestTopNavItem(pathname, search);
  const activeMenuPath = activeDestination?.path;
  const links = GUEST_TOP_NAV.map(item => ({
    to: item.path,
    Icon: item.icon,
    label: pickLang(language, { ru: item.labelRu, en: item.labelEn, th: item.labelTh }),
    active: activeDestination?.path === item.path,
  }));
  const partnerLinks = [
    { to: R.FOR_OWNERS, label: t('Собственникам', 'For owners', 'สำหรับเจ้าของ') },
    { to: R.FOR_REAL_ESTATE_DEVELOPERS, label: t('Застройщикам', 'For developers', 'สำหรับผู้พัฒนา') },
    { to: R.FOR_LOCAL_SERVICE_PROVIDERS, label: t('Поставщикам услуг', 'For service providers', 'สำหรับผู้ให้บริการ') },
    { to: listingOfferHref('experience'), label: t('Поставщикам впечатлений', 'For experience providers', 'สำหรับผู้จัดกิจกรรม') },
    { to: R.FOR_MANAGEMENT_COMPANIES, label: t('Управляющим компаниям', 'For management companies', 'สำหรับบริษัทจัดการ') },
  ];
  const listLabel = t('Разместить объявление', 'Post a listing', 'ลงประกาศ');
  return (
    <header ref={headerRef} className={`consumer-header${overlay ? ' consumer-header-overlay' : ''}`}>
      <div className="consumer-header-inner" data-public-frame={overlay ? 'overlay' : frame} style={!overlay && frame !== 'default' ? { maxWidth: PUBLIC_CONTENT_WIDTH[frame] } : undefined}>
        <BrandWordmark className="consumer-wordmark" tone={overlay ? 'onNavy' : 'default'} />
          <nav className="consumer-nav" aria-label={t('Основные разделы', 'Main navigation', 'เมนูหลัก')}>
            {links.map(({ to, label, active }) => (
              <Link
                key={to}
                to={to}
                className="ds-focus"
                onPointerEnter={() => prefetchRoute(to)}
                onFocus={() => prefetchRoute(to)}
                aria-current={active ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger className="ds-focus inline-flex items-center gap-1">{t('Партнёрам', 'Partners', 'พาร์ทเนอร์')}<ChevronDown className="size-4" aria-hidden="true" /></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-64">
                <DropdownMenuItem asChild className="min-h-11"><Link to={R.LIST_WITH_US}><Plus className="mr-2 size-4" aria-hidden="true" />{listLabel}</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                {partnerLinks.map(link => <DropdownMenuItem key={link.to} asChild className="min-h-11"><Link to={link.to}>{link.label}</Link></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        <div className="consumer-utilities">
          {onSearch && <button type="button" onClick={(event) => onSearch(event.currentTarget)} className="consumer-icon" aria-label={t('Поиск', 'Search', 'ค้นหา')} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K"><Search aria-hidden="true" /></button>}
          <div className="consumer-secondary-utilities"><GlobalPreferencesControls showCurrency={!overlay} className={overlay ? 'consumer-overlay-preferences' : undefined} /></div>
          {headerActions}
          {!overlay && <div className="consumer-secondary-utilities"><MiniCart /></div>}
          {user ? <UserAvatarMenu consumerHeader /> : <Link className="consumer-login" to={signInPath}>{t('Войти', 'Sign in', 'เข้าสู่ระบบ')}</Link>}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><button ref={menuTrigger} type="button" className="consumer-menu" aria-label={t('Открыть меню', 'Open menu', 'เปิดเมนู')}><Menu aria-hidden="true" /></button></SheetTrigger>
            <SheetContent
              closeLabel={t('Закрыть меню', 'Close menu', 'ปิดเมนู')}
              className={`consumer-task-menu w-[min(100vw,24rem)]${overlay ? '' : ' consumer-header-menu'}`}
              onCloseAutoFocus={(event) => {
                if (openingSearchFromMenu.current) {
                  openingSearchFromMenu.current = false;
                  event.preventDefault();
                }
              }}
            >
              <div className="consumer-task-menu-heading">
                <SheetTitle>myUNO</SheetTitle>
                <SheetDescription>{t('Что хотите сделать?', 'What would you like to do?', 'คุณต้องการทำอะไร?')}</SheetDescription>
              </div>
              <div className="consumer-task-menu-body">
                {onSearch && (
                  <Button
                    variant="outline"
                    className="consumer-task-search"
                    onClick={() => {
                      openingSearchFromMenu.current = true;
                      setOpen(false);
                      onSearch(menuTrigger.current ?? undefined);
                    }}
                  >
                    <Search aria-hidden="true" />{t('Найти на myUNO', 'Search myUNO', 'ค้นหาใน myUNO')}
                  </Button>
                )}
                <nav aria-label={t('Меню', 'Menu', 'เมนู')}>
                  <section className="consumer-task-section" aria-labelledby="consumer-homes-heading">
                    <h2 id="consumer-homes-heading">{t('Жильё', 'Find a home', 'ค้นหาที่พัก')}</h2>
                    <Link
                      to={R.PROPERTY_RENT}
                      onPointerEnter={() => prefetchRoute(R.PROPERTY_RENT)}
                      onFocus={() => prefetchRoute(R.PROPERTY_RENT)}
                      onClick={() => setOpen(false)}
                      className="consumer-task-row"
                      aria-current={activeMenuPath === R.PROPERTY_RENT ? 'page' : undefined}
                    >
                      <Building2 aria-hidden="true" /><span>{t('Жильё', 'Stays', 'ที่พัก')}</span><ChevronRight aria-hidden="true" />
                    </Link>
                    <div className="consumer-task-options">
                      <Link to={`${R.PROPERTY_SEARCH}?mode=rent&tenancy=short`} onClick={() => setOpen(false)}>{t('Посуточно', 'For a holiday', 'สำหรับวันหยุด')}</Link>
                      <Link to={`${R.PROPERTY_SEARCH}?mode=rent&tenancy=long`} onClick={() => setOpen(false)}>{t('На длительный срок', 'For a longer stay', 'พักระยะยาว')}</Link>
                      <Link to={`${R.PROPERTY_SEARCH}?mode=rent&tenancy=medium`} onClick={() => setOpen(false)}>{t('На несколько месяцев', 'For a few months', 'พักหลายเดือน')}</Link>
                      <Link
                        to={R.PROPERTY_BUY}
                        onPointerEnter={() => prefetchRoute(R.PROPERTY_BUY)}
                        onFocus={() => prefetchRoute(R.PROPERTY_BUY)}
                        onClick={() => setOpen(false)}
                        aria-current={activeMenuPath === R.PROPERTY_BUY ? 'page' : undefined}
                      >
                        {t('Купить жильё', 'Buy a home', 'ซื้อที่อยู่อาศัย')}
                      </Link>
                    </div>
                  </section>
                  <section className="consumer-task-section" aria-labelledby="consumer-life-heading">
                    <h2 id="consumer-life-heading">{t('Впечатления, сервисы и жизнь на острове', 'Experiences, services and island life', 'ประสบการณ์ บริการ และชีวิตบนเกาะ')}</h2>
                    {links.filter(l => l.to !== R.PROPERTY_RENT && l.to !== R.PROPERTY_BUY).map(({ to, label, Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        onPointerEnter={() => prefetchRoute(to)}
                        onFocus={() => prefetchRoute(to)}
                        onClick={() => setOpen(false)}
                        className="consumer-task-row"
                        aria-current={activeMenuPath === to ? 'page' : undefined}
                      >
                        <Icon aria-hidden="true" /><span>{label}</span><ChevronRight aria-hidden="true" />
                      </Link>
                    ))}
                  </section>
                  <section className="consumer-task-section" aria-labelledby="consumer-personal-heading">
                    <h2 id="consumer-personal-heading">{t('Личный кабинет', 'Your plans', 'แผนของคุณ')}</h2>
                    <Link to={R.BOOKINGS} onClick={() => setOpen(false)} className="consumer-task-row" aria-current={pathname === R.BOOKINGS || pathname.startsWith(`${R.BOOKINGS}/`) ? 'page' : undefined}><CalendarDays aria-hidden="true" /><span>{t('Заявки и бронирования', 'Requests and bookings', 'คำขอและการจอง')}</span><ChevronRight aria-hidden="true" /></Link>
                    <Link to="/cart" onClick={() => setOpen(false)} className="consumer-task-row" aria-current={pathname === '/cart' ? 'page' : undefined}><ShoppingBag aria-hidden="true" /><span>{t('Корзина', 'Cart', 'ตะกร้า')}</span><ChevronRight aria-hidden="true" /></Link>
                    {!user && <Link to={signInPath} onClick={() => setOpen(false)} className="consumer-task-row"><LogIn aria-hidden="true" /><span>{t('Войти', 'Sign in', 'เข้าสู่ระบบ')}</span><ChevronRight aria-hidden="true" /></Link>}
                  </section>
                  <Link to={R.SUPPORT} onClick={() => setOpen(false)} className="consumer-task-row"><HelpCircle aria-hidden="true" /><span>{t('Помощь', 'myUNO help', 'ความช่วยเหลือ myUNO')}</span><ChevronRight aria-hidden="true" /></Link>
                  <details className="consumer-task-partners">
                    <summary>{t('Партнёрам', 'Partners', 'พาร์ทเนอร์')}<ChevronRight aria-hidden="true" /></summary>
                    <Link to={R.LIST_WITH_US} onClick={() => setOpen(false)} className="consumer-task-row"><Plus aria-hidden="true" /><span>{listLabel}</span></Link>
                    {partnerLinks.map(link => <Link key={link.to} to={link.to} onClick={() => setOpen(false)} className="consumer-task-row">{link.label}</Link>)}
                  </details>
                </nav>
                <div className="consumer-task-preferences">
                  <p>{t('Язык, валюта и оформление', 'Make yourself at home', 'ตั้งค่าตามที่คุณต้องการ')}</p>
                  <GlobalPreferencesControls />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

    </header>
  );
}
