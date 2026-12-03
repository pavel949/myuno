import { describe, it, expect, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { CONCIERGE_CONTACTS } from '../config/contacts';
import { INBOX_SOURCES } from '../adminInbox';
import {
  REQUEST_ALERT_RECIPIENTS,
  createRequestAlertRuntime,
  inboxLink,
  requestAlertMessage,
  requestAlertSender,
} from '../../../supabase/functions/_shared/request-alerts.mjs';

const MIGRATION = readFileSync('supabase/migrations/20261201120000_request_alert_outbox.sql', 'utf8');
const EXTENSION = readFileSync('supabase/migrations/20261202190000_request_alert_management_magnets.sql', 'utf8');
const id = '00000000-0000-4000-8000-000000000001';
const lead = { id, source: 'property_inquiries', kind: 'new', recipient: '66630827085', name: 'Guest', phone: '+66 800', message: 'Is it free in May?' };
const provider = { ultraInstance: 'instance1', ultraToken: 'synthetic' };

describe('request alert recipients and sources', () => {
  it('are the owner-approved concierge numbers, in code and in the database CHECK', () => {
    expect(REQUEST_ALERT_RECIPIENTS).toEqual(CONCIERGE_CONTACTS.map((c) => c.phone.slice(1)));
    expect(MIGRATION).toContain(`recipient IN ('66630827085', '66954243332')`);
  });

  it('cover exactly the admin Inbox sources, so every alert links somewhere an operator can act', () => {
    for (const source of INBOX_SOURCES) {
      expect(MIGRATION + EXTENSION).toContain(`'${source}'`);
      expect(() => requestAlertMessage({ ...lead, source })).not.toThrow();
    }
  });
});

describe('request alert message', () => {
  it('carries the request, contact details and the Inbox link', () => {
    const body = requestAlertMessage(lead);
    expect(body.split('\n')[0]).toBe('myUNO — new rental enquiry');
    expect(body).toContain('Name: Guest');
    expect(body).toContain('Phone: +66 800');
    expect(body).toContain('Is it free in May?');
    expect(body).toContain(inboxLink('property_inquiries', id));
    expect(inboxLink('nb_leads', id)).toBe(`https://myuno.app/admin/inbox?source=nb_leads&request=${id}`);
  });

  it('marks escalations as urgent', () => {
    expect(requestAlertMessage({ ...lead, kind: 'escalation' }).split('\n')[0])
      .toBe('URGENT — Rental enquiry not picked up for 15 minutes');
  });

  it('omits empty fields, strips control characters and bounds length', () => {
    const body = requestAlertMessage({ ...lead, email: '', phone: null, message: `a\u0000b${'x'.repeat(5000)}` });
    expect(body).not.toContain('Email:');
    expect(body).not.toContain('Phone:');
    expect(body).not.toContain('\u0000');
    expect(body.length).toBeLessThan(1600);
  });

  it('refuses unknown sources and malformed ids', () => {
    expect(() => requestAlertMessage({ ...lead, source: 'orders' })).toThrow('invalid_alert');
    expect(() => requestAlertMessage({ ...lead, id: '../admin' })).toThrow('invalid_alert');
  });
});

describe('request alert transport', () => {
  it('does not enable sending without configured credentials', () => {
    expect(requestAlertSender({})).toEqual({});
    expect(requestAlertSender({ ultraInstance: 'not-an-instance', ultraToken: 'x' })).toEqual({});
  });

  it.each(REQUEST_ALERT_RECIPIENTS)('sends only to approved %s', async (recipient) => {
    const fetchApi = vi.fn().mockResolvedValue(new Response(JSON.stringify({ sent: 'true', id: 42 })));
    const send = requestAlertSender(provider, fetchApi);
    expect(await send.whatsapp({ lead: { ...lead, recipient } })).toEqual({ accepted: true, reference: '42' });
    expect(fetchApi.mock.calls[0][1].body.get('to')).toBe(`+${recipient}`);
  });

  it('never contacts the provider for any other destination', async () => {
    const fetchApi = vi.fn();
    expect(await requestAlertSender(provider, fetchApi).whatsapp({ lead: { ...lead, recipient: '11111111' } })).toEqual({});
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it.each([{ sent: false, id: 42 }, { sent: true, id: 0 }, { sent: true, id: 42, error: 'rejected' }, { unexpected: true }])(
    'never treats HTTP 200 alone as accepted: %j',
    async (result) => {
      const send = requestAlertSender(provider, async () => new Response(JSON.stringify(result)));
      expect(await send.whatsapp({ lead })).toEqual({});
    },
  );
});

describe('request alert dispatcher', () => {
  const secret = 's'.repeat(32);

  it('checks the scheduler secret before opening a privileged client', async () => {
    const open = vi.fn();
    const handler = createRequestAlertRuntime({ schedulerSecret: secret, cryptoApi: webcrypto, createServiceClient: open, providerConfig: {} });
    expect((await handler(new Request('http://localhost', { method: 'POST' }))).status).toBe(401);
    expect((await handler(new Request('http://localhost', { method: 'POST', headers: { 'x-scheduler-secret': 'wrong'.repeat(8) } }))).status).toBe(401);
    expect((await handler(new Request('http://localhost', { method: 'POST', headers: { 'x-scheduler-secret': secret }, body: '{}' }))).status).toBe(400);
    expect(open).not.toHaveBeenCalled();
  });

  it('records each recipient outcome independently', async () => {
    const finished: unknown[][] = [];
    const rpc = vi.fn(async (name: string, args: Record<string, unknown>) =>
      name === 'claim_request_alerts'
        ? { data: REQUEST_ALERT_RECIPIENTS.map((recipient: string, i: number) => ({ job_id: String(i), token: 't', channel: 'whatsapp', lead: { ...lead, recipient } })), error: null }
        : (finished.push([args.p_id, args.p_outcome, args.p_reference]), { data: true, error: null }));
    const fetchApi = vi.fn(async (_url: string, options: { body: URLSearchParams }) => {
      if (options.body.get('to') === '+66630827085') return new Response(JSON.stringify({ sent: true, id: 'accepted-1' }));
      throw new Error('synthetic timeout');
    });
    const handler = createRequestAlertRuntime({ schedulerSecret: secret, cryptoApi: webcrypto, createServiceClient: () => ({ rpc }), providerConfig: provider, fetchApi });
    const response = await handler(new Request('http://localhost', { method: 'POST', headers: { 'x-scheduler-secret': secret } }));
    expect((await response.json()).counts).toMatchObject({ accepted: 1, uncertain: 1 });
    expect(finished).toContainEqual(['0', 'accepted', 'accepted-1']);
    expect(finished).toContainEqual(['1', 'uncertain', null]);
  });
});
