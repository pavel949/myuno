/**
 * SideRail — universal sidebar for workspace roles (owner / vendor / admin / team).
 *
 * Replaces MCSidebar, AdminSidebar, VendorSidebar, GuestSidebar.
 * Reads SIDEBAR_NAV[role] from the SSOT navigation model.
 *
 * Visibility:
 *  - On mobile: drawer for workflows, bottom bar for primary destinations.
 *  - Mini-collapse (icons only) on tablet (768–1023px).
 *  - Full-width by default on desktop (≥1024px); collapse/expand uses the `SidebarTrigger`
 *    in `TopBar` only (avoids duplicating the toggle in this rail).
 *  - Returns null when role has no sidebar (consumer roles).
 */
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import '@/styles/mc-workspace.css';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { pickLang } from '@/lib/i18n/pickLang';
import { useBusinessRole } from '@/hooks/useBusinessRole';
import { useMyProperties } from '@/hooks/useMyProperties';
import {
  SIDEBAR_NAV,
  hasSidebar,
  getOwnerSidebarForRole,
  getOwnerSidebarForViewport,
  getActiveOwnerSidebarPath,
  type NavRoleKey,
  type SidebarNavGroup,
} from '@/lib/nav/navigationModel';

interface SideRailProps {
  role: NavRoleKey;
  /** Optional badge counts keyed by SidebarNavItem.badgeKey */
  badges?: Partial<Record<'tasks' | 'messages' | 'pendingContent' | 'pendingProviders', number>>;
}

export function SideRail({ role, badges }: SideRailProps) {
  const location = useLocation();
  const groupHintId = React.useId();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { state, isMobile, setOpenMobile, setOpen } = useSidebar();
  const [showAdminTools, setShowAdminTools] = React.useState(false);
  const toolsId = React.useId();
  const contentRef = React.useRef<HTMLDivElement>(null);
  const toolsAnchor = React.useRef<HTMLDivElement>(null);
  const { role: businessRole } = useBusinessRole();
  const { allProperties } = useMyProperties();
  const labelOf = (value: { labelEn: string; labelRu: string; labelTh?: string }) => pickLang(language, { en: value.labelEn, ru: value.labelRu, th: value.labelTh });
  const isCollapsed = !isMobile && state === 'collapsed';

  const isOwner = role === 'owner';
  const isAdmin = role === 'admin';
  const isWorkspace = isOwner || isAdmin;
  const groups: SidebarNavGroup[] = isOwner
    ? getOwnerSidebarForViewport(getOwnerSidebarForRole(businessRole, { propertyCount: allProperties?.length ?? 0 }), isMobile)
    : SIDEBAR_NAV[role];

  const ownerActivePath = isOwner ? getActiveOwnerSidebarPath(groups, location.pathname) : isAdmin
    ? groups.flatMap(group => group.items)
      .filter(item => item.path === location.pathname || (item.path !== '/admin' && location.pathname.startsWith(`${item.path}/`)))
      .sort((a, b) => b.path.length - a.path.length)[0]?.path
    : undefined;
  const activeDestination = groups.flatMap(group => group.items).find(item => item.path === ownerActivePath);
  const allToolsActive = location.pathname === '/mc/modules';
  const toolsLabel = pickLang(language, { en: 'All tools', ru: 'Все инструменты', th: 'เครื่องมือทั้งหมด' });
  const workspaceLabel = isAdmin
    ? pickLang(language, { en: 'Platform administration', ru: 'Администрирование', th: 'การดูแลแพลตฟอร์ม' })
    : pickLang(language, { en: 'Management workspace', ru: 'Кабинет управления', th: 'พื้นที่จัดการ' });
  const currentDestination = activeDestination ? labelOf(activeDestination) : (allToolsActive ? toolsLabel : undefined);

  const isActive = (path: string) => {
    if (isWorkspace) return path === ownerActivePath;
    if (path === location.pathname) return true;
    // Treat root dashboards as exact-match to avoid every subpath highlighting them.
    if (path === '/admin' || path === '/vendor' || path === '/mc' || path === '/team') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(`${path}/`) || location.pathname === path;
  };

  const groupHasActive = (group: SidebarNavGroup) =>
    group.items.some((item) => isActive(item.path));

  // Preserve the full SSOT inventory and command search, while keeping the
  // daily rail as short as MC's. Deep links reveal their specialist group.
  const adminSettings = isAdmin ? groups.find(group => group.railSection === 'settings')?.items[0] : undefined;
  const specialistGroups = isAdmin ? groups.filter(group => group.railSection === 'tools') : [];
  const activeSpecialistPath = specialistGroups.flatMap(group => group.items).find(item => isActive(item.path))?.path;
  React.useEffect(() => {
    setShowAdminTools(Boolean(activeSpecialistPath));
  }, [role, activeSpecialistPath, location.pathname]);
  const visibleGroups = isAdmin
    ? groups.filter(group => group.railSection === 'primary' || (showAdminTools && specialistGroups.includes(group)))
    : groups;
  React.useEffect(() => {
    if (!isAdmin) return;
    if (showAdminTools) toolsAnchor.current?.scrollIntoView?.({ block: 'nearest' });
    else contentRef.current?.scrollTo?.({ top: 0 });
  }, [isAdmin, showAdminTools, activeSpecialistPath]);

  if (!hasSidebar(role)) return null;

  const handleNavigate = (path: string) => {
    navigate(path);
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className={cn("border-r border-border", isWorkspace && 'mc-workspace-sidebar')}>
      {!isCollapsed && (
        <SidebarHeader className={cn('border-b', isWorkspace ? 'mc-workspace-sidebar gap-1 border-sidebar-border px-4 py-4' : 'border-border/70 px-2 py-2')}>
          {isWorkspace ? (
            <>
              {isMobile ? (
                <>
                  <SheetTitle className="text-base font-semibold leading-tight text-sidebar-foreground">{workspaceLabel}</SheetTitle>
                  <SheetDescription className="sr-only">
                    {pickLang(language, { en: 'Navigation for workspace tasks', ru: 'Переход к задачам кабинета', th: 'เมนูสำหรับงานในพื้นที่จัดการ' })}
                  </SheetDescription>
                </>
              ) : <p className="text-base font-semibold leading-tight">{workspaceLabel}</p>}
              {currentDestination && (
                <p className="break-words text-sm leading-snug text-muted-foreground">
                  {pickLang(language, { en: 'You are here:', ru: 'Сейчас:', th: 'หน้าปัจจุบัน:' })}{' '}
                  <span className="font-medium text-sidebar-foreground">{currentDestination}</span>
                </p>
              )}
            </>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">
              {pickLang(language, { en: 'Navigation', ru: 'Навигация', th: 'เมนู' })}
            </span>
          )}
        </SidebarHeader>
      )}
      <SidebarContent ref={contentRef} id={toolsId} className={cn(isWorkspace && 'mc-workspace-sidebar mc-rail-content gap-0 py-2')}>
        {visibleGroups.map((group) => {
          const hasCurrent = groupHasActive(group);
          const open = (!group.mobileQuickLinks && hasCurrent) || group.defaultOpen || false;
          const groupLabel = labelOf(group);
          const currentGroup = isWorkspace && hasCurrent;
          const standalonePrimary = isAdmin && group.railSection === 'primary' && group.items.length === 1;
          return (
            <Collapsible key={`${group.labelEn}:${hasCurrent}:${isCollapsed}`} defaultOpen={standalonePrimary || isCollapsed || open}
              ref={isAdmin && (activeSpecialistPath ? hasCurrent : group === specialistGroups[0]) ? toolsAnchor : undefined}>
              <SidebarGroup>
                {!isCollapsed && !standalonePrimary && (
                  <CollapsibleTrigger asChild>
                    <SidebarGroupLabel asChild
                      className={cn(
                        'flex cursor-pointer items-center justify-between transition-colors hover:text-foreground',
                        isWorkspace && 'gap-2',
                        isWorkspace && hasCurrent && 'mc-rail-current-group',
                      )}
                    >
                      <button type="button" aria-describedby={currentGroup ? groupHintId : undefined}>
                        <span>{groupLabel}</span>
                        {currentGroup && (
                          <>
                            <span aria-hidden className="ml-auto size-2 shrink-0 rounded-full bg-sidebar-ring" />
                            <span id={groupHintId} hidden>
                              {pickLang(language, { en: 'Contains current page', ru: 'Здесь текущая страница', th: 'มีหน้าปัจจุบัน' })}
                            </span>
                          </>
                        )}
                        <ChevronDown aria-hidden className="mc-rail-chevron size-3.5 shrink-0 transition-transform" />
                      </button>
                    </SidebarGroupLabel>
                  </CollapsibleTrigger>
                )}
                <CollapsibleContent>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.path);
                        const label = labelOf(item);
                        const badge = item.badgeKey ? badges?.[item.badgeKey] : undefined;
                        return (
                          <SidebarMenuItem key={item.path}>
                            <SidebarMenuButton
                              isActive={active}
                              aria-current={active ? (item.path === location.pathname ? 'page' : 'location') : undefined}
                              tooltip={label}
                              onClick={() => handleNavigate(item.path)}
                              className={cn(
                                'cursor-pointer h-auto min-h-10 py-2',
                                active && 'bg-sidebar-accent text-sidebar-accent-foreground font-medium',
                                isWorkspace && 'mc-rail-destination min-h-11',
                              )}
                            >
                              <Icon className="size-5 shrink-0" aria-hidden />
                              <span className="min-w-0 break-words leading-snug" style={{ whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip' }}>{label}</span>
                              {badge && badge > 0 ? (
                                <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                                  {badge > 99 ? '99+' : badge}
                                </span>
                              ) : null}
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        );
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          );
        })}
      </SidebarContent>
      {isWorkspace && (
        <SidebarFooter className="mc-workspace-sidebar border-t border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => {
                  if (isOwner) handleNavigate('/mc/modules');
                  else {
                    setShowAdminTools(value => !value);
                    if (isCollapsed) setOpen(true);
                  }
                }}
                tooltip={toolsLabel}
                isActive={isOwner ? allToolsActive : showAdminTools}
                aria-current={isOwner && allToolsActive ? 'page' : undefined}
                aria-expanded={isAdmin ? showAdminTools : undefined}
                aria-controls={isAdmin ? toolsId : undefined}
                className="mc-rail-destination h-auto min-h-11 py-2"
              >
                <LayoutGrid className="size-5 shrink-0" aria-hidden />
                <span className="min-w-0 whitespace-normal break-words">{toolsLabel}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {adminSettings && <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleNavigate(adminSettings.path)} tooltip={labelOf(adminSettings)}
                isActive={isActive(adminSettings.path)} aria-current={isActive(adminSettings.path) ? 'page' : undefined}
                className="mc-rail-destination h-auto min-h-11 py-2">
                <adminSettings.icon className="size-5 shrink-0" aria-hidden />
                <span className="min-w-0 whitespace-normal break-words">{labelOf(adminSettings)}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>}
          </SidebarMenu>
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  );
}
