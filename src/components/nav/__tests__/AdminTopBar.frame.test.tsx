import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { TopBar } from '../TopBar';
import { ECOSYSTEM_HEADER_INNER } from '@/design-system/ecosystemLayout';
import { AdminCommandPalette, useAdminCommandPalette } from '@/components/admin/AdminCommandPalette';

function AdminSearchHarness() {
  const { open, setOpen } = useAdminCommandPalette();
  return <><TopBar role="admin" /><AdminCommandPalette open={open} onOpenChange={setOpen} /></>;
}

vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (key: string) => key }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'synthetic-admin' } }) }));
vi.mock('@/hooks/useScrollBehavior', () => ({ useScrolled: () => false }));
vi.mock('@/hooks/useGlobalSearch', () => ({ useGlobalSearch: () => ({ results: [], isLoading: false, aiAnswer: null, aiLoading: false }) }));
vi.mock('@/components/uno/GlobalPreferencesControls', () => ({ GlobalPreferencesControls: () => null }));
vi.mock('@/components/layout/UserAvatarMenu', () => ({ UserAvatarMenu: () => <button>Fixture avatar</button> }));
vi.mock('@/components/market/MiniCart', () => ({ MiniCart: () => null }));
vi.mock('@/components/nav/ConsumerHeader', () => ({ ConsumerHeader: () => <div data-testid="consumer-header-boundary" /> }));
vi.mock('@/components/nav/Breadcrumbs', () => ({ Breadcrumbs: () => <span>Fixture crumbs</span> }));
vi.mock('@/components/ui/sidebar', () => ({ SidebarTrigger: () => <button>Fixture sidebar trigger</button> }));
// cmdk scrolls its selected item; JSDOM does not implement browser scrolling.
const originalScrollIntoView = Element.prototype.scrollIntoView;
beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });
afterAll(() => { Element.prototype.scrollIntoView = originalScrollIntoView; });
afterEach(cleanup);

it('uses the available admin work area and its PageShell gutter without widening other workspaces', () => {
  const admin = render(<MemoryRouter initialEntries={['/admin/properties']}><TopBar role="admin" /></MemoryRouter>);
  const adminFrames = admin.container.querySelectorAll('header > div > div, header > div:first-child');
  const primary = admin.container.querySelector('header > div:first-child')!;
  expect(primary).toHaveClass('max-w-none', 'px-[var(--page-padding-x)]');
  expect(primary).not.toHaveClass('max-w-[1280px]');
  expect([...adminFrames].some(node => node.classList.contains('max-w-none'))).toBe(true);
  admin.unmount();
  const owner = render(<MemoryRouter initialEntries={['/mc']}><TopBar role="owner" /></MemoryRouter>);
  const ownerFrame = owner.container.querySelector('header > div:first-child')!;
  for (const token of ECOSYSTEM_HEADER_INNER.split(/\s+/)) expect(ownerFrame).toHaveClass(token);
  expect(ownerFrame).not.toHaveClass('max-w-none');
});

it('opens admin commands from the header and returns focus to its opener after Escape', async () => {
  render(<MemoryRouter initialEntries={['/admin']}><AdminSearchHarness /></MemoryRouter>);
  const opener = screen.getByRole('button', { name: 'Search admin tools' });
  // JSDOM click does not perform the browser's native focus-on-click step.
  opener.focus();
  fireEvent.click(opener);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Add New Provider')).toBeVisible();
  expect(screen.queryByRole('dialog', { name: 'Search myUNO' })).not.toBeInTheDocument();
  await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(opener).toHaveFocus());
}, 15000);

it('opens a cold consumer search from Ctrl+K and subsequent global search events', async () => {
  render(<MemoryRouter><TopBar {...{ role: 'guest' as const }} /></MemoryRouter>);
  expect(screen.queryByRole('dialog', { name: 'Search myUNO' })).not.toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
  const dialog = await screen.findByRole('dialog', { name: 'Search myUNO' }, { timeout: 5000 });
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent(window, new Event('myuno:open-search'));
  expect(await screen.findByRole('dialog', { name: 'Search myUNO' })).toBeInTheDocument();
}, 10000);
