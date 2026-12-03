// Request alerts: WhatsApp copies of new customer requests + 15-minute escalation.
// Data side: supabase/migrations/20261201120000_request_alert_outbox.sql.
// Reuses the reviewed consultation-outbox worker (scheduler admission before any
// privileged access, per-job leases, acceptance ≠ delivery, no replay).
import { createWorker } from './consultation-outbox/worker.mjs';
import { schedulerAuthorization } from './consultation-outbox/adapters.mjs';

/** Owner-approved recipients (2026-12-01). The database enforces the same list. */
export const REQUEST_ALERT_RECIPIENTS = Object.freeze(['66630827085', '66954243332']);

const SOURCE_LABELS = Object.freeze({
  property_inquiries: 'Rental enquiry',
  service_orders: 'Service request',
  listing_applications: 'Listing application',
  partner_applications: 'Partner application',
  consultation_requests: 'Consultation request',
  nb_leads: 'New-build lead',
  help_requests: 'Concierge request',
  property_management_requests: 'Property management request',
  lead_magnet_submissions: 'Lead magnet submission',
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/** Admin Inbox deep link for every supported source (src/lib/adminInbox.ts). */
export function inboxLink(source, id) {
  return `https://myuno.app/admin/inbox?${new URLSearchParams({ source, request: id })}`;
}

export function requestAlertMessage(lead) {
  if (!lead || !UUID_RE.test(String(lead.id)) || !(lead.source in SOURCE_LABELS)) throw new Error('invalid_alert');
  const label = SOURCE_LABELS[lead.source];
  const heading = lead.kind === 'escalation'
    ? `URGENT — ${label} not picked up for 15 minutes`
    : `myUNO — new ${label.toLowerCase()}`;
  const lines = [heading];
  const add = (name, value, max) => {
    const text = clean(value, max);
    if (text) lines.push(`${name}: ${text}`);
  };
  add('Name', lead.name, 120);
  add('Phone', lead.phone, 40);
  add('Email', lead.email, 255);
  add('About', lead.subject, 200);
  const message = clean(lead.message, 1200);
  if (message) lines.push('', message);
  lines.push('', inboxLink(lead.source, lead.id));
  return lines.join('\n');
}

export function requestAlertSender({ ultraInstance, ultraToken }, fetchApi = fetch) {
  if (typeof ultraInstance !== 'string' || !/^instance\d+$/.test(ultraInstance) || !ultraToken) return {};
  return {
    whatsapp: async ({ lead, signal }) => {
      if (!REQUEST_ALERT_RECIPIENTS.includes(lead?.recipient)) return {}; // fixed server allowlist
      const response = await fetchApi(`https://api.ultramsg.com/${ultraInstance}/messages/chat`, {
        method: 'POST', signal, redirect: 'error',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token: ultraToken, to: `+${lead.recipient}`, body: requestAlertMessage(lead) }),
      });
      const result = await response.json();
      const reference = result && ['string', 'number'].includes(typeof result.id) ? String(result.id) : '';
      return response.ok && !result?.error && ['true', true].includes(result?.sent) && reference && reference !== '0'
        ? { accepted: true, reference }
        : {};
    },
  };
}

export function createRequestAlertRuntime({
  schedulerSecret, createServiceClient, providerConfig, fetchApi = globalThis.fetch, cryptoApi = globalThis.crypto,
}) {
  return createWorker({
    authorize: schedulerAuthorization(schedulerSecret, cryptoApi),
    openStore: async () => {
      const client = createServiceClient();
      return {
        claim: async () => {
          const { data, error } = await client.rpc('claim_request_alerts');
          if (error || !Array.isArray(data)) throw new Error('claim_unconfirmed');
          return data;
        },
        finish: async (id, token, outcome, reference) => {
          const { data, error } = await client.rpc('finish_request_alert', {
            p_id: id, p_token: token, p_outcome: outcome, p_reference: reference,
          });
          if (error) throw new Error('finish_unconfirmed');
          return data === true;
        },
      };
    },
    readContacts: async () => ({ whatsapp: 'fixed-request-alert-recipients' }),
    send: requestAlertSender(providerConfig, fetchApi),
  });
}
