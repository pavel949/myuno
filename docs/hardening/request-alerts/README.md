# Request alerts: every customer request reaches a person within 15 minutes

Phase 3 of the readiness plan. Owner decisions, 2026-12-01:

- Every customer request type alerts **both** approved WhatsApp numbers:
  +66630827085 (Thai/English) and +66954243332 (Pavel, Russian/English).
- A request still not picked up **15 minutes** after intake is re-alerted to Pavel as **URGENT**.

## Why

An inventory of public intake on 2026-12-01 found that five request types notified nobody: rental enquiries (`property_inquiries`), marketplace service requests (`service_orders`), listing applications, management requests and lead-magnet submissions. A sixth path, new-build leads, still posts to the archived `nb-lead-notify` function. Consultation requests only create an in-app bell notification. Other alerts are fired from the visitor's browser, so a closed tab or a network error loses them.

## What it does

| Source (Inbox) | New alert | Escalation after 15 min |
|---|---|---|
| `property_inquiries` — rental enquiry | both numbers | Pavel |
| `service_orders` (`service_type = 'marketplace'`) | both numbers | Pavel |
| `listing_applications` — on submit (`draft` → `pending`) | both numbers | Pavel |
| `partner_applications` | both numbers | Pavel |
| `consultation_requests` | both numbers | Pavel |
| `nb_leads` (non-PEYLAA) | both numbers | Pavel |
| `nb_leads` PEYLAA (`source LIKE 'peylaa%'`) | — (`peylaa-lead-notify` already alerts) | Pavel |
| `help_requests` (concierge) | — (concierge outbox / legacy sender) | Pavel |
| `property_management_requests` (`request_management` only) | both numbers | Pavel |
| `lead_magnet_submissions` (unlinked only) | both numbers | Pavel |

"Picked up" means the request left the admin Inbox **New** bucket (`src/lib/adminInbox.ts`). The SQL predicate `private.request_alert_open` mirrors it exactly. To acknowledge a request, an operator changes its status in `/admin/inbox`, for example to In progress or Contacted.

The message has English labels, the customer's name, phone, email and request text, and a deep link to the request in the Inbox.

The extension migration adds customer management requests and unmirrored lead-magnet submissions to Inbox. Private invitations, transfers and delegate onboarding remain outside operator intake. Management acknowledgement uses a separate timestamp, never accepts a delegation. A project magnet with a successfully committed mirror uses `nb_leads` as its sole Inbox and alert source; a failed or missing mirror leaves the original submission actionable. The direct B2B form is covered by the database trigger. Telegram notification in `magnet-submit` is replaced by the durable WhatsApp path. No historical backfill.

## Design

- `supabase/migrations/20261201120000_request_alert_outbox.sql`: a private queue (`private.request_alert_outbox`), `AFTER INSERT` triggers on the seven sources, plus `claim_request_alerts()` and `finish_request_alert()`, which only `service_role` may execute.
- `supabase/functions/dispatch-request-alerts`: the scheduler-only dispatcher, built on the reviewed consultation-outbox worker (`_shared/request-alerts.mjs`).
- It follows the same semantics as the concierge outbox: per-recipient leases, acceptance is not delivery, an expired lease becomes `uncertain`, and nothing is ever replayed automatically.

Safety properties, each covered by `src/lib/__tests__/requestAlerts.postgres.test.ts` against a real PostgreSQL:

- **Intake is never blocked.** Every trigger catches its own errors, so a customer request is saved even if alerting is broken.
- **Fixed recipients.** A `CHECK` constraint in the database and an allowlist in the sender both enforce them. No caller can choose a destination or a message body.
- **No backlog blast.** A job not sent within 6 hours expires, so activating late cannot replay old requests.
- **Abuse budget.** At most 60 messages per rolling hour. Excess jobs wait, escalations go first, and nothing is dropped before the 6-hour expiry.
- **No duplicates.** `UNIQUE(source, request_id, kind, recipient)` allows one new alert and one escalation per request.
- **Tight permissions.** `anon` and `authenticated` can neither read the queue nor call its functions.

## Activation (owner)

**Extension rollout gate:** `feature_flag:request_alerts_extended` defaults off, so new-source jobs cannot reach an old dispatcher. Existing sources continue under their original flag; no flag is changed by this patch. Deploy the extension migration, `magnet-submit`, Inbox UI and dispatcher, then verify the atomic RPC and drain old in-flight submissions. Review pending linked jobs before turning on the extension. The old edge path sent Telegram; stop the previous function's traffic / dispatcher during cutover if necessary to avoid overlapping legacy notifications. The legacy `trg_nb_lead_notify` function excludes `magnet:%` while retaining its existing trigger enabled/disabled state. Turn the extension on last with `INSERT INTO public.system_settings (key,value) VALUES ('feature_flag:request_alerts_extended','{"enabled":true}'::jsonb) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value;` Verify synthetic submissions in staging only. The requester/recipient RLS is preserved; platform admin access uses the existing `has_role(..., 'admin')` predicate. `uno_team` is not granted access implicitly.


1. **Migration:** it is applied by Lovable Cloud with the rest of `supabase/migrations`. Once applied, it starts queueing immediately, but nothing is sent until step 4.
2. **Secret:** in the Supabase edge function secrets, set `REQUEST_ALERTS_SCHEDULER_SECRET` to a random value of at least 32 characters. `ULTRAMSG_INSTANCE` and `ULTRAMSG_TOKEN` already exist for the other WhatsApp alerts. Do not send test messages to the real numbers.
3. **Deploy** the `dispatch-request-alerts` function.
4. **Schedule** a bodyless `POST` to `https://kakkwibljrjsawxgnupk.supabase.co/functions/v1/dispatch-request-alerts` every minute, with the header `x-scheduler-secret: <secret>`. Any scheduler that can send a header works. A request with a body is rejected (`400`), so the scheduler must not attach one: `pg_net`'s `http_post` always sends a body and cannot be used.
5. **Switch it on last**, once steps 2–4 are verified. Until then, the dispatcher sends nothing even when it is called (ARCHITECTURE_V2 §13.7):

```sql
INSERT INTO public.system_settings (key, value, description)
VALUES ('feature_flag:request_alerts', '{"enabled": true}'::jsonb,
        'Phase 3: WhatsApp alerts + 15-minute escalation for customer requests')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
```

Requests that arrived before the switch was turned on are not sent if they are older than 6 hours.

## Verification (read-only)

```sql
-- Queue health by source and state (no customer data)
SELECT source, kind, state, count(*) FROM private.request_alert_outbox
WHERE created_at > now() - interval '24 hours' GROUP BY 1, 2, 3 ORDER BY 1, 2, 3;

-- Requests that escalated today (the response-time SLA was missed)
SELECT source, count(*) FROM private.request_alert_outbox
WHERE kind = 'escalation' AND created_at > now() - interval '24 hours' GROUP BY 1;
```

The dispatcher's response contains only counts (`accepted`, `uncertain`, `blocked`, `rejected`). `blocked` with a configured provider means the WhatsApp credentials are missing or invalid.

## Operating rules

- **One alert path per source.** If the separate consultation outbox (`docs/hardening/lead-outbox-review`) is ever activated, remove `consultation_requests` from this queue in the same release: drop its trigger and its entry in the `CHECK` constraint. Never send both.
- **Retries.** `uncertain` and `blocked` jobs are never resent automatically. Check the request in the Inbox first; it may already have been handled. There is deliberately no public retry endpoint.
- **Consolidation.** The concierge outbox stays as reviewed for now. Merge the two queues once both are live, so there is a single alert path.

## Rollback

1. **Fastest:** set `feature_flag:request_alerts` to `{"enabled": false}`. Nothing is sent from the next dispatcher run onward, and no redeploy is needed. Alternatively, stop the scheduler. Either way, requests continue to be saved and remain visible in the Inbox.
2. To stop queueing as well:

```sql
DROP TRIGGER IF EXISTS request_alert_property_inquiries ON public.property_inquiries;
DROP TRIGGER IF EXISTS request_alert_service_orders ON public.service_orders;
DROP TRIGGER IF EXISTS request_alert_listing_applications ON public.listing_applications;
DROP TRIGGER IF EXISTS request_alert_partner_applications ON public.partner_applications;
DROP TRIGGER IF EXISTS request_alert_consultation_requests ON public.consultation_requests;
DROP TRIGGER IF EXISTS request_alert_nb_leads ON public.nb_leads;
DROP TRIGGER IF EXISTS request_alert_help_requests ON public.help_requests;
DROP TRIGGER IF EXISTS request_alert_property_management_requests ON public.property_management_requests;
DROP TRIGGER IF EXISTS request_alert_lead_magnet_submissions ON public.lead_magnet_submissions;
REVOKE EXECUTE ON FUNCTION public.claim_request_alerts() FROM service_role;
REVOKE EXECUTE ON FUNCTION public.finish_request_alert(uuid, uuid, text, text) FROM service_role;
```

Keep the queue table: it is the audit trail of what was sent.
