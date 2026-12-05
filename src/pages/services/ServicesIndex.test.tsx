// URL/reader contract tests render filter contents inline; real sheet behavior is covered separately.
import { isUnopenableCatalogueTile } from '@/lib/services/serviceDiscoveryProjection';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import ServicesIndex from './ServicesIndex';
import { isKnownRoute } from '@/lib/nav/routeRegistry';
import { serviceCatalogueReturnTo } from '@/lib/services/serviceNavigation';
import { isFocusHiddenPath, setFocusModeActive } from '@/lib/focus/focusMode';
import { CATEGORIES, LIFE_SITUATIONS, type CategoryEntry } from '@/lib/catalog/taxonomy';
const state = vi.hoisted(() => ({ loading: false, error: false, fallback: false, providerOnly: false, legacyHome: false, homeShape: '' }));
vi.mock('@/lib/catalog/useCatalogFromDB', () => ({ useCatalogFromDB: () => {
  const original = CATEGORIES.find(category => category.id === 'cat-home-services')!;
  const legacy = { ...original, id: 'cat-home-living' as CategoryEntry['id'], labelEn: 'Home & Living' };
  let categories = state.legacyHome ? CATEGORIES.map(category => category.id === original.id ? legacy : category) : CATEGORIES;
  if (state.homeShape === 'dual') categories = [...CATEGORIES, legacy];
  if (state.homeShape === 'inactive') categories = [...CATEGORIES.map(category => category.id === original.id ? { ...category, status: 'soon' as const } : category), legacy];
  if (state.homeShape === 'empty') categories = [{ ...legacy, services: [] }];
  return { categories, lifeSituations: LIFE_SITUATIONS, isFromDB: !state.fallback, isLoading: state.loading, error: state.error ? new Error('fixture') : null, refetch: vi.fn() };
} }));
vi.mock('@/components/services/MarketplaceFilterSheet', () => ({ MarketplaceFilterSheet: ({ children, onApply }: { children: React.ReactNode; onApply: () => void }) => <>{children}<button onClick={onApply}>Apply fixture filters</button></> }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/components/miniapp/MiniAppLayout', () => ({ MiniAppLayout: ({ children, onSearchChange, searchValue, filterButton }: { filterButton: ReactNode; children: ReactNode; onSearchChange: (s: string) => void; searchValue: string }) => <><input type="search" aria-label="Search services…" value={searchValue} onChange={e => onSearchChange(e.target.value)} />{filterButton}{children}</> }));
vi.mock('@/hooks/useServiceMarketplace', () => ({ useMarketplaceServices: () => ({ data: state.providerOnly ? [{ name_en: 'Synthetic provider offer', provider: { name: 'Synthetic' } }] : [], isLoading: false, isError: false }) }));
vi.mock('@/components/services/MarketplaceServiceGrid', () => ({ MarketplaceServiceGrid: ({ onConcierge, categorySlugs }: { onConcierge: () => void; categorySlugs?: string[] }) => <><output data-testid="offer-scope">{categorySlugs?.join(',') ?? 'all'}</output><button onClick={onConcierge}>Fixture concierge fallback</button></> }));
vi.mock('@/components/concierge/ConciergeHelpSheet', () => ({ ConciergeHelpSheet: ({ sourceData }: { sourceData: Record<string, unknown> }) => <output data-testid="concierge-context">{JSON.stringify(sourceData)}</output> }));
vi.mock('@/components/services', () => ({ ServiceFunctionCard: ({ fn, onClick }: { fn: { name: string }; onClick: () => void }) => <button onClick={onClick}>{fn.name}</button> }));
function Location() { const l = useLocation(); const navigate = useNavigate(); return <><output data-testid="location">{l.pathname}{l.search}{l.hash}|{JSON.stringify(l.state)}</output><button onClick={() => navigate(-1)}>Back fixture</button><button onClick={() => navigate(1)}>Forward fixture</button></>; }
function mount(path = '/discover/services') { return render(<MemoryRouter initialEntries={[{ pathname: path.split('?')[0], search: path.includes('?') ? '?'+path.split('?')[1] : '', state: { from: 'trip' } }]}><Routes><Route path="/discover/services" element={<ServicesIndex />} /><Route path="/services/order/:id" element={<div>Request details</div>} /></Routes><Location /></MemoryRouter>); }
afterEach(() => { cleanup(); setFocusModeActive(true); });
beforeEach(() => { setFocusModeActive(false); state.loading = false; state.error = false; state.fallback = false; state.providerOnly = false; state.legacyHome = false; state.homeShape = ''; Element.prototype.scrollIntoView = vi.fn(); Element.prototype.hasPointerCapture = vi.fn(() => false); });
const select = (name: string, option: string) => { fireEvent.keyDown(screen.getByRole('combobox', { name }), { key: 'Enter' }); fireEvent.click(screen.getByRole('option', { name: option })); };
describe('canonical services hub', () => {
  it('labels offer filters inactive for templates then preserves them on provider handoff', () => {
    mount('/discover/services?category=ac&district=Rawai&date=2099-01-01&maxPrice=1000&ref=trip');
    expect(screen.getByText(/filters are saved but inactive for request templates/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Browse provider offers' }));
    expect(screen.getByTestId('location')).toHaveTextContent('district=Rawai');
    expect(screen.getByTestId('location')).toHaveTextContent('maxPrice=1000');
    expect(screen.getByTestId('location')).not.toHaveTextContent('category=ac');
  });
  it('keeps valid public offers in the selected category without sending the guest back to all services', () => {
    mount('/discover/services?category=cat-business-legal&district=Rawai&ref=trip');
    const category = CATEGORIES.find(value => value.id === 'cat-business-legal')!;
    const scope = screen.getByTestId('offer-scope');
    expect(scope).toHaveTextContent(category.id);
    expect(scope.textContent?.split(',')).not.toContain('cat-health-wellness');
    expect(screen.getByTestId('location')).toHaveTextContent('category=cat-business-legal&district=Rawai&ref=trip');
  });

  it('hands the current offer filters to concierge without another booking writer', async () => {
    mount('/discover/services?q=cleaning&district=Rawai&date=2099-01-01&minPrice=0&maxPrice=1000&currency=THB&ref=trip');
    fireEvent.click(screen.getByRole('button', { name: 'Fixture concierge fallback' }));
    const output = await screen.findByTestId('concierge-context');
    const context = JSON.parse(output.textContent!);
    expect(context.filters).toMatchObject({ q: 'cleaning', district: 'Rawai', date: '2099-01-01', minPrice: '0', maxPrice: '1000', currency: 'THB', ref: 'trip' });
    expect(context.returnTo).toContain('district=Rawai');
    expect(context.handoff).toBe('structured_service_request_when_matched');
  });
  it('preserves the selected child when search follows before the router commits', () => {
    state.legacyHome = true;
    mount('/discover/services?category=cat-home-living&ref=rapid');
    act(() => {
      fireEvent.click(document.querySelector('[data-home-category-id="ac"]')!);
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Cleaning' } });
    });
    const route = screen.getByTestId('location').textContent!;
    expect(route).toContain('category=ac');
    expect(route).toContain('home=cat-home-living');
    expect(route).toContain('q=Cleaning');
    expect(screen.getByRole('button', { name: 'AC Cleaning' })).toBeVisible();
  });

  it('puts legal, health and family categories before the provider-only empty layer', () => {
    mount('/discover/services?ref=first-step');
    const menu = screen.getByTestId('service-discovery-menu');
    for (const id of ['cat-business-legal', 'cat-health-wellness', 'cat-family-kids', 'cat-pet-services']) {
      const category = CATEGORIES.find(item => item.id === id)!;
      expect(within(menu).getByRole('button', { name: category.labelEn })).toBeVisible();
    }
    const providerFallback = screen.getByRole('button', { name: 'Fixture concierge fallback' });
    expect(menu.compareDocumentPosition(providerFallback) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const legal = CATEGORIES.find(item => item.id === 'cat-business-legal')!;
    fireEvent.click(within(menu).getByRole('button', { name: legal.labelEn }));
    expect(screen.getByTestId('location')).toHaveTextContent('category=cat-business-legal');
    expect(screen.getByTestId('location')).toHaveTextContent('ref=first-step');
    for (const link of within(screen.getByTestId('service-catalogue-results')).getAllByRole('link')) {
      expect(legal.services.map(service => service.path)).toContain(link.getAttribute('href'));
    }
  });

  it('offers equal views and real specialised routes without duplicate services', () => {
    mount();
    expect(screen.getByRole('tab', { name: 'By category' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'By situation' })).toBeVisible();
    const menu = screen.getByTestId('service-discovery-menu');
    expect(within(menu).getByRole('button', { name: 'Home services' })).toBeVisible();
    expect(within(menu).getByRole('button', { name: 'Transport' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'All categories' }));
    expect(screen.getByRole('button', { name: 'Tourism & Activities' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Yachts' })).toHaveAttribute('href', '/yachts');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('service-catalogue-results')).toBeNull();
    expect(menu.querySelector('[data-category-id="cat-emergency"]')).toBeNull();
    fireEvent.click(within(menu).getByRole('button', { name: 'Transport' }));
    const links = within(screen.getByTestId('service-catalogue-results')).getAllByRole('link');
    expect(new Set(links.map(link => link.getAttribute('href'))).size).toBe(links.length);
    expect(links.some(link => link.getAttribute('href') === '/transport/airport-transfer')).toBe(true);
    expect(screen.getByRole('link', { name: 'My requests' })).toHaveAttribute('href', '/bookings');
  });
  it.each(CATEGORIES.filter(parent => !['cat-real-estate', 'cat-partner-portal'].includes(parent.id) && (!parent.status || ['available', 'info'].includes(parent.status)) && parent.services.some(item => !item.status || ['available', 'info'].includes(item.status))).map(parent => [parent.id]))('keeps registered active destinations for expanded category %s', id => {
    mount('/discover/services?category='+id);
    while (screen.queryByRole('button', { name: 'Show more' })) fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    const grid = screen.getByTestId('service-catalogue-results');
    for (const link of within(grid).getAllByRole('link')) expect(isKnownRoute(link.getAttribute('href')!)).toBe(true);
    const renderedHeadings = new Set(within(grid).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent));
    for (const parent of CATEGORIES) for (const service of parent.services.filter(item => item.status === 'soon' || item.status === 'pro')) expect(renderedHeadings.has(service.labelEn)).toBe(false);
    expect(screen.queryByRole('button', { name: /role/i })).toBeNull();
  });
  it.each(['/services?category=ac', '/discover/services?q=cleaning'])('accepts an existing catalogue return %s', path => {
    expect(serviceCatalogueReturnTo(path)).toBe(path);
  });
  it.each([null, '//evil.test', 'https://evil.test', '/services/order/123', '/discover/services#outside'])('rejects unsafe catalogue return %s', path => {
    expect(serviceCatalogueReturnTo(path)).toBe('/discover/services');
  });
  it('uses category and situation as projections over identical service destinations', () => {
    mount('/discover/services?q=transfer');
    const original = within(screen.getByTestId('service-catalogue-results')).getAllByRole('link').map(link => link.getAttribute('href'));
    fireEvent.click(screen.getByRole('tab', { name: 'By situation' }));
    expect(within(screen.getByTestId('service-catalogue-results')).getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(original);
    expect(screen.getByRole('searchbox')).toHaveValue('transfer');
  });
  it('groups the eleven home children and restores legacy category requests', () => {
    mount('/discover/services?category=ac&q=cleaning');
    expect(screen.getByRole('button', { name: 'Air Conditioning', pressed: true })).toBeVisible();
    expect(screen.getByText('AC Cleaning')).toBeVisible();
    expect(screen.queryByText('AC Installation')).toBeNull();
    fireEvent.click(screen.getByText('AC Cleaning'));
    expect(screen.getByTestId('location').textContent).toContain('returnTo=%2Fdiscover%2Fservices%3Fcategory%3Dac%26q%3Dcleaning');
    fireEvent.click(screen.getByText('Back fixture'));
    expect(screen.getByRole('searchbox')).toHaveValue('cleaning');
    expect(screen.getByText(/Prices are estimates/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'All home services' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    expect(screen.getByTestId('home-category-menu').querySelectorAll('[data-home-category-id]')).toHaveLength(11);
    expect(screen.getByRole('button', { name: 'All home services', pressed: true })).toBeVisible();
  });
  it.each(['cat-home-services', 'cat-home-living', 'home-services', 'services'])('opens eleven home choices through %s against legacy runtime inventory', id => {
    state.legacyHome = true;
    mount('/discover/services?category='+id+'&ref=legacy');
    expect(screen.getByTestId('home-category-menu').querySelectorAll('[data-home-category-id]')).toHaveLength(11);
    expect(screen.getByTestId('location')).toHaveTextContent('category='+id);
    fireEvent.click(screen.getByRole('button', { name: 'Air Conditioning' }));
    expect(screen.getByTestId('location')).toHaveTextContent('category=ac&ref=legacy');
    fireEvent.click(screen.getByText('AC Cleaning'));
    expect(screen.getByTestId('location')).toHaveTextContent('/services/order/');
    fireEvent.click(screen.getByText('Back fixture'));
    expect(screen.getByRole('button', { name: 'Air Conditioning', pressed: true })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'All home services' }));
    expect(screen.getByTestId('location')).toHaveTextContent('category=cat-home-living&ref=legacy');
  });
  it('shows the returned legacy home category in the initial primary menu', () => {
    state.legacyHome = true;
    mount();
    const menu = screen.getByTestId('service-discovery-menu');
    expect(menu.querySelector('[data-category-id="cat-home-living"]')).not.toBeNull();
    fireEvent.click(menu.querySelector('[data-category-id="cat-home-living"]')!);
    expect(screen.getByTestId('home-category-menu')).toBeVisible();
  });
  it('keeps an active empty legacy parent discoverable with all request choices', () => {
    state.homeShape = 'empty';
    mount();
    expect(screen.queryByText('No services found')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Home & Living' }));
    expect(screen.getByTestId('home-category-menu').querySelectorAll('[data-home-category-id]')).toHaveLength(11);
    expect(screen.getByTestId('service-request-grid')).toBeVisible();
  });
  it('retains the selected second parent through child URL, Back and All home services', () => {
    state.homeShape = 'dual';
    mount('/discover/services?category=cat-home-living&ref=second');
    fireEvent.click(screen.getByRole('button', { name: 'Air Conditioning' }));
    expect(screen.getByTestId('location')).toHaveTextContent('home=cat-home-living');
    fireEvent.click(screen.getByText('AC Cleaning'));
    fireEvent.click(screen.getByText('Back fixture'));
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Home & Living');
    fireEvent.click(screen.getByRole('button', { name: 'All home services' }));
    expect(screen.getByTestId('location')).toHaveTextContent('category=cat-home-living');
    expect(screen.getByTestId('location').textContent).not.toContain('home=');
  });
  it('uses explicit child parent context when both aliases are active', () => {
    state.homeShape = 'dual';
    mount('/discover/services?category=ac&home=cat-home-living');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Home & Living');
    fireEvent.click(screen.getByRole('button', { name: 'All home services' }));
    expect(screen.getByTestId('location')).toHaveTextContent('category=cat-home-living');
  });
  it.each(['category=ac', 'category=home-services'])('requires a choice for ambiguous Home URL %s', query => {
    state.homeShape = 'dual';
    mount('/discover/services?'+query);
    expect(screen.getByText(/Several home categories/)).toBeVisible();
    expect(screen.queryByTestId('service-request-grid')).toBeNull();
  });
  it.each(['category=cat-home-services', 'category=ac&home=cat-home-services', 'category=ac&home=unknown'])('does not replace unavailable exact parent in %s', query => {
    state.homeShape = 'inactive';
    mount('/discover/services?'+query);
    expect(screen.getByText(/selected home category is unavailable/)).toBeVisible();
    expect(screen.queryByTestId('service-request-grid')).toBeNull();
  });
  it('records a pointer/focus tab selection only once and restores the prior view with Back', () => {
    mount('/discover/services?ref=history');
    const situation = screen.getByRole('tab', { name: 'By situation' });
    act(() => { fireEvent.mouseDown(situation, { button: 0 }); fireEvent.focus(situation); });
    expect(situation).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('location')).not.toHaveTextContent('browse=');
    fireEvent.click(screen.getByRole('button', { name: 'Apply fixture filters' }));
    fireEvent.click(screen.getByText('Back fixture'));
    expect(screen.getByTestId('service-discovery-menu')).toBeVisible();
    expect(screen.getByTestId('location')).toHaveTextContent('/discover/services?ref=history|');
    fireEvent.click(screen.getByText('Forward fixture'));
    expect(screen.getByTestId('service-situation-menu')).toBeVisible();
    const category = screen.getByRole('tab', { name: 'By category' });
    act(() => { fireEvent.mouseDown(category, { button: 0 }); fireEvent.focus(category); });
    fireEvent.click(screen.getByRole('button', { name: 'Apply fixture filters' }));
    fireEvent.click(screen.getByText('Back fixture'));
    expect(screen.getByTestId('service-situation-menu')).toBeVisible();
  });
  it('preserves query, opaque state and URL context during category Back/Forward and reset', () => {
    mount('/discover/services?ref=trip');
    fireEvent.click(screen.getByRole('button', { name: 'All categories' })); fireEvent.click(screen.getByRole('button', { name: 'Tourism & Activities' }));
    expect(screen.getByTestId('location').textContent).toContain('category=cat-tourism');
    fireEvent.click(screen.getByText('Back fixture'));
    expect(screen.getByTestId('service-discovery-menu')).toBeVisible();
    fireEvent.click(screen.getByText('Forward fixture'));
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Tourism & Activities');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zz-unmatched' } });
    expect(screen.getByText('No services found')).toBeVisible();
    fireEvent.click(screen.getByText('Clear search and filters'));
    expect(screen.getByTestId('location')).toHaveTextContent('ref=trip|{"from":"trip"}');
  });
  it('shows hidden-view filters and combines them deterministically', () => {
    mount('/discover/services?category=cat-transport&situation=arrival&browse=situations');
    expect(screen.getByRole('combobox', { name: 'Situation' })).not.toHaveTextContent('All');
    fireEvent.click(screen.getByRole('tab', { name: 'By category' }));
    expect(screen.getByLabelText('Applied filters')).toBeDefined();
  });
  it.each(['photography', 'cat-unknown'])('does not silently replace unsupported category %s', category => {
    mount('/discover/services?category='+category);
    expect(screen.getByText('No services found')).toBeVisible();
    expect(screen.queryByText('AC Cleaning')).toBeNull();
  });
  it('does not show a false empty state when only a provider offer matches', () => {
    state.providerOnly = true;
    mount('/discover/services?q=synthetic');
    expect(screen.queryByText('No services found')).toBeNull();
  });
  it('makes the unresolved provider filter limitation explicit and preserves the search when clearing it', () => {
    state.providerOnly = true;
    mount('/discover/services?category=cat-home-services&situation=resident&q=synthetic&ref=trip');
    expect(screen.getByText(/Clear the category and situation/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Browse provider offers' }));
    expect(screen.getByRole('searchbox')).toHaveValue('synthetic');
    expect(screen.getByTestId('location')).toHaveTextContent('q=synthetic&ref=trip');
    expect(screen.queryByText('No services found')).toBeNull();
  });
  it('does not assign all home request templates to a situation from one sibling service tag', () => {
    mount('/discover/services?situation=emergency&q=AC&ref=review');
    expect(screen.queryByText('AC Cleaning')).toBeNull();
    expect(screen.getByText(/Specific home requests are not classified by situation/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Browse home requests' }));
    expect(screen.getByText('AC Cleaning')).toBeVisible();
    expect(screen.getByRole('searchbox')).toHaveValue('AC');
    expect(screen.getByTestId('location')).toHaveTextContent('ref=review');
    expect(screen.getByTestId('location').textContent).not.toContain('situation=');
  });
  it('keeps unknown situations empty instead of broadening results', () => {
    mount('/discover/services?situation=unknown');
    expect(screen.getByText('No services found')).toBeVisible();
  });
  it.each(['loading', 'error', 'fallback'])('does not show fallback supply in %s state', phase => {
    state.loading = phase === 'loading'; state.error = phase === 'error'; state.fallback = phase === 'fallback'; mount();
    expect(screen.queryByTestId('service-catalogue-results')).toBeNull();
    expect(phase === 'loading' ? screen.getByText('Loading catalogue…') : screen.getByRole('alert')).toBeVisible();
  });
});


describe('focused services catalogue', () => {
  it('updates mounted categories immediately when focus mode changes and preserves the selected URL', () => {
    setFocusModeActive(true);
    mount('/discover/services?ref=focus');
    expect(screen.queryByRole('button', { name: 'Health & Wellness' })).toBeNull();
    act(() => setFocusModeActive(false));
    fireEvent.click(screen.getByRole('button', { name: 'Health & Wellness' }));
    const target = screen.getByTestId('location').textContent;
    expect(target).toContain('category=cat-health-wellness');
    act(() => setFocusModeActive(true));
    expect(screen.getByText('No services found')).toBeVisible();
    expect(screen.queryByTestId('service-catalogue-results')).toBeNull();
    expect(screen.getByTestId('location').textContent).toBe(target);
    act(() => setFocusModeActive(false));
    expect(screen.getByTestId('service-catalogue-results')).toBeVisible();
    expect(screen.getByTestId('location').textContent).toBe(target);
  });

  it.each(CATEGORIES.filter(parent => !['cat-real-estate', 'cat-partner-portal'].includes(parent.id) && (!parent.status || ['available', 'info'].includes(parent.status))).map(parent => [parent.id]))('never renders hidden destinations for focused category %s', id => {
    setFocusModeActive(true);
    mount('/discover/services?category='+id);
    while (screen.queryByRole('button', { name: 'Show more' })) fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    const grid = screen.queryByTestId('service-catalogue-results');
    const parent = CATEGORIES.find(item => item.id === id)!;
    const expected = parent.services.filter(item => (!item.status || ['available', 'info'].includes(item.status)) && !isFocusHiddenPath(item.path)
      && !isUnopenableCatalogueTile(item.path, new Set(CATEGORIES.map(item => item.id as string))));
    if (expected.length) {
      expect(grid).not.toBeNull();
      const links = within(grid!).getAllByRole('link');
      expect(links.every(link => !isFocusHiddenPath(link.getAttribute('href')) && isKnownRoute(link.getAttribute('href')!))).toBe(true);
      expect(links).toHaveLength(new Set(expected.map(item => item.id)).size);
    } else {
      expect(grid).toBeNull();
      if (id !== 'cat-home-services') expect(screen.getByText('No services found')).toBeVisible();
    }
  });
});
