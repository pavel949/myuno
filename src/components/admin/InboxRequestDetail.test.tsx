import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { InboxRequestDetail } from './InboxRequestDetail';
import { INBOX_SOURCES } from '@/lib/adminInbox';
const state = vi.hoisted(() => ({ actor: 'admin-a', admin: true, read: vi.fn(), update: vi.fn(), extended: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: state.actor } }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/hooks/useIsAdmin', () => ({ useIsAdmin: () => ({ isAdmin: state.admin, isLoading: false, error: null }) }));
vi.mock('@/lib/adminInbox', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/adminInbox')>(), fetchInboxRequest: (...args: unknown[]) => state.read(...args), updateHelpInboxStatus: (...args: unknown[]) => state.update(...args), acknowledgeExtendedInbox: (...args: unknown[]) => state.extended(...args) }));
const id = '11111111-1111-4111-8111-111111111111';
let client: QueryClient;
beforeEach(() => { state.admin = true; state.actor = 'admin-a'; state.read.mockReset().mockResolvedValue({ id, message: 'Exact selected message', name: 'Selected person' }); client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); });
afterEach(() => { cleanup(); client.clear(); });
const detail = (source: string, requestId = id) => <QueryClientProvider client={client}><MemoryRouter><InboxRequestDetail source={source} requestId={requestId} onClose={() => {}} /></MemoryRouter></QueryClientProvider>;
it.each(INBOX_SOURCES)('opens the chosen %s record independently of queue rows', async source => {
  render(detail(source)); await waitFor(() => expect(state.read).toHaveBeenCalledWith(source, id));
  await waitFor(() => expect(client.getQueryData(['admin-inbox-request', 'admin-a', source, id])).toMatchObject({ id }));
});
it('does not fetch invalid links or unknown sources', () => { render(detail('orders')); expect(screen.getByRole('alert')).toHaveTextContent('Invalid'); expect(state.read).not.toHaveBeenCalled(); });
it('does not fetch for a non-admin', () => { state.admin = false; render(detail('nb_leads')); expect(screen.getByRole('alert')).toHaveTextContent('not authorized'); expect(state.read).not.toHaveBeenCalled(); });
it('removes former actor data when admission is revoked', async () => {
  const view = render(detail('property_inquiries')); await screen.findByText('Exact selected message');
  state.actor = 'other-user'; state.admin = false; view.rerender(detail('property_inquiries'));
  expect(screen.queryByText('Exact selected message')).toBeNull(); expect(state.read).toHaveBeenCalledTimes(1);
});
it('reports missing records and preserves retry for read failures', async () => {
  state.read.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(null);
  render(detail('nb_leads')); await screen.findByText('Could not load request.'); fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByText('Request not found or unavailable.');
});
it('shows the saved newbuild context when opening a consultation from the inbox', async () => {
  const project = '22222222-2222-4222-8222-222222222222';
  const unit = '33333333-3333-4333-8333-333333333333';
  state.read.mockResolvedValue({ id, vertical_metadata: {
    request_only: true, project_id: project, unit_id: unit, intent: 'documents',
  } });
  render(detail('consultation_requests'));
  const summary = await screen.findByRole('region', { name: 'Newbuild enquiry' });
  expect(summary).toHaveTextContent(unit);
  expect(summary).toHaveTextContent('Documents');
  expect(screen.getByRole('link', { name: project })).toHaveAttribute('href', '/property/offplan/' + project);
});

it('retrieves the exact property question without following a stored arbitrary URL', async () => {
  const property = '44444444-4444-4444-8444-444444444444';
  state.read.mockResolvedValue({ id, vertical_metadata: { request_only: true, property_id: property,
    intent: 'rental_enquiry', mode: 'rent', tenancy: 'long', public_url: 'https://example.invalid' } });
  render(detail('consultation_requests'));
  const propertyLink = await screen.findByRole('link', { name: 'Open rental property' });
  const url = new URL(propertyLink.getAttribute('href')!, 'http://localhost');
  expect(url.pathname).toBe('/property/' + property);
  expect(url.searchParams.get('mode')).toBe('rent');
  expect(url.searchParams.get('tenancy')).toBe('long');
  expect(screen.getByRole('link', { name: 'Handle this request' })).toHaveAttribute('href', '/admin/consultations?request=' + id);
});

it('starts work on the exact Help request once and reads back the new status', async () => {
  state.read.mockResolvedValue({ id, status: 'new', subject: 'Synthetic question' });
  state.update.mockReset().mockImplementation(async () => {
    state.read.mockResolvedValue({ id, status: 'in_progress', subject: 'Synthetic question' });
    return true;
  });
  render(detail('help_requests'));
  const start = await screen.findByRole('button', { name: 'Start working' });
  fireEvent.click(start);
  fireEvent.click(start);
  await screen.findByText('Status saved.');
  expect(state.update).toHaveBeenCalledExactlyOnceWith(id, 'new');
  expect(await screen.findByRole('button', { name: 'Close request' })).toBeVisible();
});

it('acknowledges management intake without accepting the property invitation', async () => {
  state.read.mockResolvedValue({ id, status: 'pending', workflow_status: 'pending' });
  state.extended.mockReset().mockImplementation(async () => {
    state.read.mockResolvedValue({ id, status: 'in_progress', workflow_status: 'pending' }); return true;
  });
  render(detail('property_management_requests'));
  const button = await screen.findByRole('button', { name: 'Start working' });
  fireEvent.click(button); fireEvent.click(button);
  await screen.findByText('Status saved.');
  expect(state.extended).toHaveBeenCalledExactlyOnceWith('property_management_requests', id, 'pending', undefined);
  expect(screen.queryByRole('button', { name: 'Start working' })).toBeNull();
});
it.each(['lead_magnet_submissions','nb_leads'])('marks the canonical %s as contacted only', async source => {
  const mirror = source === 'nb_leads' ? 'magnet:guide' : undefined;
  state.read.mockResolvedValue({ id, status: 'new', source: mirror });
  state.extended.mockReset().mockImplementation(async () => { state.read.mockResolvedValue({ id, status: 'contacted', source: mirror }); return true; });
  render(detail(source));
  fireEvent.click(await screen.findByRole('button', { name: 'Mark contacted' }));
  await screen.findByText('Status saved.');
  expect(state.extended).toHaveBeenCalledExactlyOnceWith(source, id, 'new', mirror);
});
