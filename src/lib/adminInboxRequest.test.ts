import { beforeEach, expect, it, vi } from 'vitest';
import { fetchInbox, fetchInboxRequest, INBOX_SOURCES, updateHelpInboxStatus, acknowledgeExtendedInbox } from './adminInbox';
const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), is: vi.fn(), not: vi.fn(), select: vi.fn(), eq: vi.fn(), update: vi.fn(), result: { data: null as unknown, error: null as unknown, count: 1 } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: db.from, rpc: db.rpc } }));
const id = '11111111-1111-4111-8111-111111111111';
beforeEach(() => {
  vi.clearAllMocks(); db.result = { data: { id, message: 'Selected request' }, error: null, count: 1 };
  const chain = { select: db.select, eq: db.eq, is: db.is, not: db.not, update: db.update, maybeSingle: () => Promise.resolve(db.result), or: () => chain, order: () => chain, range: () => Promise.resolve(db.result) };
  db.from.mockReturnValue(chain); db.select.mockReturnValue(chain); db.eq.mockReturnValue(chain); db.is.mockReturnValue(chain); db.not.mockReturnValue(chain); db.rpc.mockResolvedValue({ data: 'owner@example.invalid', error: null }); db.update.mockReturnValue(chain);
});
it.each(INBOX_SOURCES)('reads the exact %s ID without a list limit or alternate domain', async source => {
  if (source === 'service_orders') db.result.data = { id, service_type: 'marketplace' };
  if (source === 'property_management_requests') db.result.data = { id, request_type: 'request_management', status: 'pending' };
  expect(await fetchInboxRequest(source, id)).toMatchObject({ id });
  expect(db.from).toHaveBeenCalledExactlyOnceWith(source);
  expect(db.eq.mock.calls).toEqual(source === 'service_orders' ? [['id', id], ['service_type', 'marketplace']] : source === 'property_management_requests' ? [['id', id], ['request_type', 'request_management']] : [['id', id]]);
  expect(db.select.mock.calls[0][0]).not.toContain('*');
  if (source === 'lead_magnet_submissions') expect(db.is).toHaveBeenCalledExactlyOnceWith('nb_lead_id', null);
  if (source === 'property_management_requests') expect(db.rpc).toHaveBeenCalledExactlyOnceWith('admin_management_request_email', { p_id: id });
});
it.each(INBOX_SOURCES)('keeps %s identity in the generated Inbox handoff', async source => {
  db.result.data = [{ id, created_at: '2026-11-13T00:00:00Z', status: 'pending', service_type: 'marketplace', request_type: 'request_management', nb_lead_id: null }];
  const result = await fetchInbox(source, 0, 'all');
  const url = new URL(result.items[0].href, 'http://localhost');
  expect(url.pathname).toBe('/admin/inbox');
  expect(url.searchParams.get('source')).toBe(source);
  expect(url.searchParams.get('request')).toBe(id);
});
it('rejects invalid IDs before network access', async () => {
  await expect(fetchInboxRequest('property_inquiries', '../other')).rejects.toThrow('Invalid');
  expect(db.from).not.toHaveBeenCalled();
});
it('distinguishes missing, denied and wrong-record results without fallback', async () => {
  db.result.data = null; expect(await fetchInboxRequest('property_inquiries', id)).toBeNull();
  db.result.error = new Error('denied'); await expect(fetchInboxRequest('property_inquiries', id)).rejects.toThrow('denied');
  db.result.error = null; db.result.data = { id: 'other' }; await expect(fetchInboxRequest('property_inquiries', id)).rejects.toThrow('identity');
  expect(db.from.mock.calls.every(([source]) => source === 'property_inquiries')).toBe(true);
});
it('keeps Help internal notes and provider identifiers out of the detail projection', async () => {
  await fetchInboxRequest('help_requests', id);
  const projection = db.select.mock.calls[0][0];
  expect(projection).toContain('preferred_channel');
  expect(projection).not.toMatch(/internal_notes|source_data|vendor_id/);
});
it('advances only the intended Help row and requires exact status readback', async () => {
  db.result.data = { id, status: 'in_progress' };
  expect(await updateHelpInboxStatus(id, 'new')).toBe(true);
  expect(db.update).toHaveBeenCalledExactlyOnceWith({ status: 'in_progress' });
  expect(db.eq.mock.calls).toEqual([['id', id], ['status', 'new']]);
  db.result.data = null;
  expect(await updateHelpInboxStatus(id, 'new')).toBe(false);
  db.result.data = { id: 'wrong', status: 'closed' };
  await expect(updateHelpInboxStatus(id, 'in_progress')).rejects.toThrow('could not be confirmed');
  await expect(updateHelpInboxStatus(id, 'closed')).rejects.toThrow('Invalid');
});

it('excludes linked magnets in both list and exact detail', async () => {
  db.result.data = { id, nb_lead_id: id };
  expect(await fetchInboxRequest('lead_magnet_submissions', id)).toBeNull();
  expect(db.is).toHaveBeenCalledWith('nb_lead_id', null);
});
it('maps a picked-up management request without modifying its business status', async () => {
  db.result.data = { id, request_type: 'request_management', status: 'pending', inbox_acknowledged_at: '2026-12-02T12:00:00Z' };
  expect(await fetchInboxRequest('property_management_requests', id)).toMatchObject({ status: 'in_progress', workflow_status: 'pending' });
  expect(db.update).not.toHaveBeenCalled();
});

it('acknowledges only the management RPC and never directly updates invitation status', async () => {
  db.rpc.mockResolvedValue({data: true,error:null});
  expect(await acknowledgeExtendedInbox('property_management_requests', id, 'pending')).toBe(true);
  expect(db.rpc).toHaveBeenCalledExactlyOnceWith('acknowledge_management_inbox', {p_id:id});
  expect(db.update).not.toHaveBeenCalled();
});
it('marks an unmirrored magnet contacted with exact compare-and-set and link guard', async () => {
  db.result.data={id,status:'contacted'};
  expect(await acknowledgeExtendedInbox('lead_magnet_submissions', id, 'new')).toBe(true);
  expect(db.eq.mock.calls).toEqual([['id',id],['status','new']]);
  expect(db.is).toHaveBeenCalledWith('nb_lead_id',null);
  await expect(acknowledgeExtendedInbox('nb_leads', id, 'new', 'other')).rejects.toThrow('Invalid');
});

it.each(['property_management_requests', 'lead_magnet_submissions'] as const)('never falls back to Help for a denied %s detail', async source => {
  db.result.error = new Error('permission denied');
  await expect(fetchInboxRequest(source, id)).rejects.toThrow('permission denied');
  expect(db.from).toHaveBeenCalledExactlyOnceWith(source);
  expect(db.rpc).not.toHaveBeenCalled();
});
