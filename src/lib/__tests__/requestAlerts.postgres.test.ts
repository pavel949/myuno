import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, chmodSync, chownSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import postgres from 'postgres';

// Applies the real migration to a disposable PostgreSQL. No production access.
let directory: string, started = false;
let sql: ReturnType<typeof postgres>;
const root = process.getuid?.() === 0;
const username = root ? 'nobody' : process.env.USER || 'agent';
const bin = process.env.POSTGRES_TEST_BIN_DIR || (() => { try { return dirname(execFileSync('which', ['postgres'], { encoding: 'utf8' }).trim()); } catch { return execFileSync('pg_config', ['--bindir'], { encoding: 'utf8' }).trim(); } })();
function run(name: string, args: string[]) { return root ? execFileSync('runuser', ['-u', username, '--', join(bin, name), ...args], { encoding: 'utf8' }) : execFileSync(join(bin, name), args, { encoding: 'utf8' }); }

const THAI = '66630827085', PAVEL = '66954243332';

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), 'myuno-request-alerts-')); chmodSync(directory, 0o700); if (root) chownSync(directory, 65534, 65534);
  run('initdb', ['-D', join(directory, 'data'), '-A', 'trust', '--no-locale']);
  run('pg_ctl', ['-D', join(directory, 'data'), '-l', join(directory, 'postgres.log'), '-o', `-k ${directory} -p 55494 -c listen_addresses=''`, '-w', 'start']); started = true;
  sql = postgres({ host: directory, port: 55494, username, database: 'postgres', max: 4, onnotice: () => {} });
  await sql.unsafe(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  CREATE TABLE property_inquiries(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text DEFAULT 'pending', name text, phone text, email text, message text, property_id uuid, created_at timestamptz DEFAULT now());
  CREATE TABLE service_orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text NOT NULL DEFAULT 'pending', service_type text, guest_name text, guest_phone text, service_name text, notes text, created_at timestamptz DEFAULT now());
  CREATE TABLE listing_applications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text NOT NULL DEFAULT 'draft', applicant_name text, applicant_phone text, applicant_email text, listing_type text, created_at timestamptz DEFAULT now());
  CREATE TABLE partner_applications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text DEFAULT 'pending', contact_name text, contact_phone text, contact_email text, business_name text, business_description text, created_at timestamptz DEFAULT now());
  CREATE TABLE consultation_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text DEFAULT 'pending', name text, phone text, email text, notes text, request_type text, created_at timestamptz DEFAULT now());
  CREATE TABLE nb_leads(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text DEFAULT 'new', full_name text, phone text, whatsapp text, email text, message text, source text, created_at timestamptz DEFAULT now());
  CREATE TABLE help_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text NOT NULL DEFAULT 'new', subject text, message text, contact_email text, contact_phone text, created_at timestamptz DEFAULT now());
  CREATE TABLE system_settings(key text PRIMARY KEY, value jsonb);
  GRANT INSERT, SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;`);
  await sql.unsafe(readFileSync('supabase/migrations/20261201120000_request_alert_outbox.sql', 'utf8'));
}, 60000);
afterAll(async () => { if (sql) await sql.end(); if (started) run('pg_ctl', ['-D', join(directory, 'data'), '-m', 'immediate', '-w', 'stop']); if (directory) rmSync(directory, { recursive: true, force: true }); });
beforeEach(async () => {
  await sql`DELETE FROM private.request_alert_outbox`;
  await sql`INSERT INTO system_settings VALUES('feature_flag:request_alerts', '{"enabled": true}') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
});

type Job = { job_id: string; channel: string; token: string; lead: Record<string, string> };
const claim = () => sql.begin(async (c) => { await c.unsafe('SET LOCAL ROLE service_role'); return c<Job[]>`SELECT * FROM claim_request_alerts()`; });
const finish = (id: string, token: string, outcome: string, ref: string | null = null) =>
  sql.begin(async (c) => { await c.unsafe('SET LOCAL ROLE service_role'); const [r] = await c`SELECT finish_request_alert(${id}, ${token}, ${outcome}, ${ref}) AS ok`; return r.ok as boolean; });
const jobs = (where = sql`TRUE`) => sql`SELECT source, request_id, kind, recipient, state FROM private.request_alert_outbox WHERE ${where} ORDER BY kind, recipient`;
const age = (minutes: number) => sql`UPDATE private.request_alert_outbox SET created_at = now() - make_interval(mins => ${minutes})`;

describe('request alert enqueue', () => {
  it('queues both approved numbers for a rental enquiry', async () => {
    const [r] = await sql`INSERT INTO property_inquiries(name, phone, message) VALUES('Guest', '+66 800', 'Is it free in May?') RETURNING id`;
    const rows = await jobs();
    expect(rows.map((j) => [j.kind, j.recipient, j.state])).toEqual([['new', THAI, 'pending'], ['new', PAVEL, 'pending']]);
    expect(rows.every((j) => j.request_id === r.id && j.source === 'property_inquiries')).toBe(true);
  });

  it('only alerts marketplace service orders', async () => {
    await sql`INSERT INTO service_orders(service_type, service_name) VALUES('internal', 'Housekeeping roster')`;
    expect(await jobs()).toHaveLength(0);
    await sql`INSERT INTO service_orders(service_type, service_name, guest_name) VALUES('marketplace', 'Deep cleaning', 'Guest')`;
    expect(await jobs()).toHaveLength(2);
  });

  it('alerts a listing application once, when submitted (not as a draft)', async () => {
    const [l] = await sql`INSERT INTO listing_applications(applicant_name) VALUES('Owner') RETURNING id`;
    expect(await jobs()).toHaveLength(0);
    await sql`UPDATE listing_applications SET status = 'pending' WHERE id = ${l.id}`;
    expect(await jobs()).toHaveLength(2);
    await sql`UPDATE listing_applications SET status = 'pending' WHERE id = ${l.id}`;
    await sql`UPDATE listing_applications SET status = 'under_review' WHERE id = ${l.id}`;
    await sql`UPDATE listing_applications SET status = 'pending' WHERE id = ${l.id}`;
    expect(await jobs()).toHaveLength(2);
  });

  it('alerts partner applications, consultations and new-build leads', async () => {
    await sql`INSERT INTO partner_applications(contact_name, business_name) VALUES('Partner', 'Spa Co')`;
    await sql`INSERT INTO consultation_requests(name, phone, request_type) VALUES('Buyer', '+7 900', 'property_purchase')`;
    await sql`INSERT INTO nb_leads(full_name, phone, source) VALUES('Investor', '+44 7', 'landing')`;
    expect((await jobs(sql`state = 'pending'`)).length).toBe(6);
  });

  it('only starts the escalation clock for requests alerted elsewhere', async () => {
    await sql`INSERT INTO help_requests(subject) VALUES('Visa help')`;
    await sql`INSERT INTO nb_leads(full_name, source) VALUES('Peylaa buyer', 'peylaa_landing')`;
    const rows = await jobs();
    expect(rows.map((j) => [j.source, j.recipient, j.state])).toEqual([['help_requests', PAVEL, 'skipped'], ['nb_leads', PAVEL, 'skipped']]);
    expect(await claim()).toHaveLength(0);
  });

  it('ignores requests created already picked up', async () => {
    await sql`INSERT INTO consultation_requests(name, status) VALUES('Imported', 'contacted')`;
    expect(await jobs()).toHaveLength(0);
  });

  it('never blocks intake when alerting fails', async () => {
    await sql.unsafe('ALTER TABLE private.request_alert_outbox RENAME TO request_alert_outbox_off');
    try {
      const [r] = await sql`INSERT INTO property_inquiries(name) VALUES('Still saved') RETURNING id`;
      expect(r.id).toBeTruthy();
    } finally {
      await sql.unsafe('ALTER TABLE private.request_alert_outbox_off RENAME TO request_alert_outbox');
    }
  });
});

describe('request alert dispatch', () => {
  it.each([['absent', null], ['off', '{"enabled": false}'], ['malformed', '"yes"']])(
    'sends nothing while feature_flag:request_alerts is %s, but keeps queueing',
    async (_label, value) => {
      if (value === null) await sql`DELETE FROM system_settings WHERE key = 'feature_flag:request_alerts'`;
      else await sql`UPDATE system_settings SET value = ${value}::jsonb WHERE key = 'feature_flag:request_alerts'`;
      await sql`INSERT INTO property_inquiries(name) VALUES('Flag off')`;
      await age(16);
      expect(await claim()).toHaveLength(0);
      expect(await jobs(sql`state = 'pending' AND kind = 'new'`)).toHaveLength(2);
      expect(await jobs(sql`kind = 'escalation'`)).toHaveLength(0);
    },
  );

  it('leases jobs once with the details the message needs', async () => {
    await sql`INSERT INTO nb_leads(full_name, whatsapp, email, message, source) VALUES('Investor', '+44 7700', 'i@example.test', '2BR, 2027', 'landing')`;
    const first = await claim();
    expect(first).toHaveLength(2);
    expect(first[0].channel).toBe('whatsapp');
    expect(first[0].lead).toMatchObject({ source: 'nb_leads', kind: 'new', name: 'Investor', phone: '+44 7700', email: 'i@example.test', message: '2BR, 2027' });
    expect(await claim()).toHaveLength(0);
    expect(await finish(first[0].job_id, first[0].token, 'accepted', 'msg-1')).toBe(true);
    await expect(finish(first[1].job_id, first[1].token, 'accepted', '')).rejects.toThrow(/reference_required/);
    expect(await finish(first[1].job_id, '00000000-0000-4000-8000-000000000000', 'uncertain')).toBe(false);
  });

  it('escalates to Pavel only, first, when nobody picked the request up in 15 minutes', async () => {
    await sql`INSERT INTO property_inquiries(name) VALUES('Waiting guest')`;
    for (const j of await claim()) await finish(j.job_id, j.token, 'accepted', `ref-${j.job_id}`);
    await age(16);
    const [esc] = await claim();
    expect(esc.lead).toMatchObject({ kind: 'escalation', recipient: PAVEL, source: 'property_inquiries' });
    await finish(esc.job_id, esc.token, 'accepted', 'esc-1');
    expect(await claim()).toHaveLength(0); // never twice
  });

  it('does not escalate a request someone already picked up', async () => {
    const [r] = await sql`INSERT INTO consultation_requests(name) VALUES('Handled') RETURNING id`;
    for (const j of await claim()) await finish(j.job_id, j.token, 'accepted', `ref-${j.job_id}`);
    await sql`UPDATE consultation_requests SET status = 'contacted' WHERE id = ${r.id}`;
    await age(20);
    expect(await claim()).toHaveLength(0);
    expect(await jobs(sql`kind = 'escalation'`)).toHaveLength(0); // not even queued
  });

  it('escalates concierge requests from their skipped marker', async () => {
    await sql`INSERT INTO help_requests(subject) VALUES('Urgent visa')`;
    await age(16);
    const [esc] = await claim();
    expect(esc.lead).toMatchObject({ source: 'help_requests', kind: 'escalation', recipient: PAVEL, subject: 'Urgent visa' });
  });

  it('drops an escalation if the request is picked up before it is sent', async () => {
    const [r] = await sql`INSERT INTO help_requests(subject) VALUES('Race') RETURNING id`;
    await age(16);
    await sql.begin(async (c) => { await c.unsafe('SET LOCAL ROLE service_role'); await c`SELECT 1`; });
    // enqueue the escalation without sending, then pick the request up
    await sql`INSERT INTO private.request_alert_outbox(source, request_id, kind, recipient) VALUES('help_requests', ${r.id}, 'escalation', ${PAVEL})`;
    await sql`UPDATE help_requests SET status = 'triaged' WHERE id = ${r.id}`;
    expect(await claim()).toHaveLength(0);
    expect((await jobs(sql`kind = 'escalation'`))[0].state).toBe('expired');
  });

  it('expires stale alerts instead of sending a backlog', async () => {
    await sql`INSERT INTO property_inquiries(name) VALUES('Old')`;
    await age(7 * 60);
    expect(await claim()).toHaveLength(0);
    expect((await jobs()).every((j) => j.state === 'expired')).toBe(true);
  });

  it('caps sending at 60 messages per hour, escalations first, without dropping the rest', async () => {
    await sql`INSERT INTO property_inquiries(name) SELECT 'Spam ' || g FROM generate_series(1, 40) g`; // 80 jobs
    let sent = 0;
    for (let i = 0; i < 6; i++) for (const j of await claim()) { await finish(j.job_id, j.token, 'accepted', `r-${j.job_id}`); sent++; }
    expect(sent).toBe(60);
    expect((await jobs(sql`state = 'pending'`)).length).toBe(20); // waiting, not dropped
    await sql`INSERT INTO help_requests(subject) VALUES('Real urgent')`;
    await sql`UPDATE private.request_alert_outbox SET created_at = now() - interval '16 minutes' WHERE source = 'help_requests'`;
    // Budget frees up an hour later; the escalation is sent before the backlog.
    await sql`UPDATE private.request_alert_outbox SET updated_at = now() - interval '61 minutes' WHERE state = 'accepted'`;
    const [first] = await claim();
    expect(first.lead).toMatchObject({ kind: 'escalation', source: 'help_requests' });
  });

  it('marks expired leases uncertain and never replays them', async () => {
    await sql`INSERT INTO property_inquiries(name) VALUES('Lost response')`;
    await claim();
    await sql`UPDATE private.request_alert_outbox SET lease_until = now() - interval '1 second' WHERE state = 'leased'`;
    expect(await claim()).toHaveLength(0);
    expect((await jobs()).every((j) => j.state === 'uncertain')).toBe(true);
  });
});

describe('request alert access', () => {
  it.each(['anon', 'authenticated'])('%s cannot claim, finish or read the queue', async (role) => {
    await expect(sql.begin(async (c) => { await c.unsafe(`SET LOCAL ROLE ${role}`); await c`SELECT * FROM claim_request_alerts()`; })).rejects.toThrow(/permission denied/);
    await expect(sql.begin(async (c) => { await c.unsafe(`SET LOCAL ROLE ${role}`); await c`SELECT finish_request_alert(gen_random_uuid(), gen_random_uuid(), 'accepted', 'x')`; })).rejects.toThrow(/permission denied/);
    await expect(sql.begin(async (c) => { await c.unsafe(`SET LOCAL ROLE ${role}`); await c`SELECT * FROM private.request_alert_outbox`; })).rejects.toThrow(/permission denied/);
  });

  it('rejects any recipient other than the two approved numbers', async () => {
    await expect(sql`INSERT INTO private.request_alert_outbox(source, request_id, kind, recipient) VALUES('nb_leads', gen_random_uuid(), 'new', '66000000000')`).rejects.toThrow(/check constraint/);
  });
});
