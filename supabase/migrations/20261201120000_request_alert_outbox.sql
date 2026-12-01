-- Phase 3 · request loop: durable WhatsApp alerts + 15-minute escalation.
-- Owner decisions 2026-12-01: every customer request type alerts both approved
-- numbers (+66630827085 Thai/English, +66954243332 Pavel Russian/English); any
-- request not picked up within 15 minutes is re-alerted to Pavel as URGENT.
--
-- Scope (the admin Inbox sources, src/lib/adminInbox.ts):
--   new alerts: property_inquiries, service_orders (marketplace), listing_applications
--               (on submit), partner_applications, consultation_requests, nb_leads
--   escalation only: help_requests (new alerts use the reviewed concierge outbox,
--               docs/hardening/concierge-crm-routing) and PEYLAA nb_leads (already
--               alerted by peylaa-lead-notify).
--
-- Safety contract:
--  * Alerting never blocks intake: every trigger swallows its own errors.
--  * Recipients are fixed by CHECK constraint; callers cannot choose them.
--  * Nothing is sent until dispatch-request-alerts is deployed and scheduled
--    (docs/hardening/request-alerts/README.md). Jobs older than 6 hours expire
--    instead of firing, so late activation cannot blast a backlog.
--  * "Picked up" = the request left the Inbox "new" bucket (mirrors adminInbox.ts).
--  * Same lease/outcome semantics as the concierge outbox: acceptance is not
--    delivery, expired leases become 'uncertain', never automatic replay.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.request_alert_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL CHECK (source IN (
    'property_inquiries', 'service_orders', 'listing_applications', 'partner_applications',
    'consultation_requests', 'nb_leads', 'help_requests')),
  request_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('new', 'escalation')),
  recipient text NOT NULL CHECK (recipient IN ('66630827085', '66954243332')),
  -- skipped: the request is alerted by another reviewed path; the row only
  -- starts its 15-minute escalation clock.
  state text NOT NULL DEFAULT 'pending' CHECK (state IN (
    'pending', 'leased', 'accepted', 'uncertain', 'blocked', 'expired', 'skipped')),
  lease_token uuid,
  lease_until timestamptz,
  provider_reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, request_id, kind, recipient),
  CHECK ((state = 'leased') = (lease_token IS NOT NULL AND lease_until IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS request_alert_outbox_pending_idx
  ON private.request_alert_outbox (created_at) WHERE state = 'pending';
CREATE INDEX IF NOT EXISTS request_alert_outbox_new_idx
  ON private.request_alert_outbox (created_at) WHERE kind = 'new';
ALTER TABLE private.request_alert_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.request_alert_outbox FROM PUBLIC, anon, authenticated, service_role;

-- Inbox "new" bucket, kept identical to adminInbox.ts storedStatuses():
-- help_requests 'new'; service_orders 'pending'; listing_applications 'pending';
-- other lead tables NULL / 'new' / 'pending' / ''.
CREATE OR REPLACE FUNCTION private.request_alert_open(p_source text, p_status text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE p_source
    WHEN 'help_requests' THEN p_status = 'new'
    WHEN 'service_orders' THEN p_status = 'pending'
    WHEN 'listing_applications' THEN p_status = 'pending'
    ELSE p_status IS NULL OR p_status IN ('new', 'pending', '')
  END
$$;

CREATE OR REPLACE FUNCTION private.enqueue_request_alert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_source text := TG_TABLE_NAME;
  v_row jsonb := to_jsonb(NEW);
  v_status text := v_row->>'status';
  v_state text := 'pending';
BEGIN
  BEGIN
    IF v_source = 'service_orders' AND v_row->>'service_type' IS DISTINCT FROM 'marketplace' THEN
      RETURN NEW;
    END IF;
    IF v_source = 'listing_applications' THEN
      -- Drafts are not requests yet: alert when the owner submits. Re-submits
      -- do not re-alert: UNIQUE(source, request_id, kind, recipient) holds one
      -- alert per request.
      IF v_status IS DISTINCT FROM 'pending' THEN RETURN NEW; END IF;
    ELSIF NOT private.request_alert_open(v_source, v_status) THEN
      RETURN NEW;
    END IF;
    -- Already alerted elsewhere: start the escalation clock only.
    IF v_source = 'help_requests'
       OR (v_source = 'nb_leads' AND coalesce(v_row->>'source', '') LIKE 'peylaa%') THEN
      v_state := 'skipped';
    END IF;

    IF v_state = 'skipped' THEN
      INSERT INTO private.request_alert_outbox (source, request_id, kind, recipient, state)
      VALUES (v_source, NEW.id, 'new', '66954243332', 'skipped')
      ON CONFLICT DO NOTHING;
    ELSE
      INSERT INTO private.request_alert_outbox (source, request_id, kind, recipient)
      VALUES (v_source, NEW.id, 'new', '66630827085'), (v_source, NEW.id, 'new', '66954243332')
      ON CONFLICT DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Never lose a customer request because alerting failed.
    RAISE WARNING 'request_alert_enqueue_failed source=% id=% sqlstate=%', v_source, NEW.id, SQLSTATE;
  END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.enqueue_request_alert() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS request_alert_property_inquiries ON public.property_inquiries;
CREATE TRIGGER request_alert_property_inquiries AFTER INSERT ON public.property_inquiries
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();
DROP TRIGGER IF EXISTS request_alert_service_orders ON public.service_orders;
CREATE TRIGGER request_alert_service_orders AFTER INSERT ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();
DROP TRIGGER IF EXISTS request_alert_listing_applications ON public.listing_applications;
CREATE TRIGGER request_alert_listing_applications AFTER INSERT OR UPDATE OF status ON public.listing_applications
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();
DROP TRIGGER IF EXISTS request_alert_partner_applications ON public.partner_applications;
CREATE TRIGGER request_alert_partner_applications AFTER INSERT ON public.partner_applications
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();
DROP TRIGGER IF EXISTS request_alert_consultation_requests ON public.consultation_requests;
CREATE TRIGGER request_alert_consultation_requests AFTER INSERT ON public.consultation_requests
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();
DROP TRIGGER IF EXISTS request_alert_nb_leads ON public.nb_leads;
CREATE TRIGGER request_alert_nb_leads AFTER INSERT ON public.nb_leads
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();
DROP TRIGGER IF EXISTS request_alert_help_requests ON public.help_requests;
CREATE TRIGGER request_alert_help_requests AFTER INSERT ON public.help_requests
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();

-- Current row of a source request, or NULL if it no longer exists.
-- p_source is constrained by the outbox CHECK; %I quotes it as an identifier.
CREATE OR REPLACE FUNCTION private.request_alert_row(p_source text, p_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v jsonb;
BEGIN
  EXECUTE format('SELECT to_jsonb(t) FROM public.%I t WHERE t.id = $1', p_source) INTO v USING p_id;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION private.request_alert_row(text, uuid) FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.claim_request_alerts()
RETURNS TABLE (job_id uuid, channel text, token uuid, lead jsonb)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE job record; r jsonb; v_token uuid; v_budget integer;
BEGIN
  -- 1. A lost provider response may mean accepted: reconcile, never replay.
  UPDATE private.request_alert_outbox SET state = 'uncertain', lease_token = NULL, lease_until = NULL, updated_at = now()
  WHERE state = 'leased' AND lease_until < now();

  -- 2. Stale alerts are noise, not information.
  UPDATE private.request_alert_outbox SET state = 'expired', updated_at = now()
  WHERE state = 'pending' AND created_at < now() - interval '6 hours';

  -- Feature flag (ARCHITECTURE_V2 §13.7): nothing is escalated or sent until
  -- feature_flag:request_alerts is {"enabled": true}. Requests keep queueing and
  -- the 6-hour expiry above still applies, so enabling late sends no backlog.
  IF NOT coalesce((SELECT CASE jsonb_typeof(s.value)
      WHEN 'object' THEN (s.value->>'enabled') = 'true'
      WHEN 'boolean' THEN s.value = 'true'::jsonb
      ELSE false END
    FROM public.system_settings s WHERE s.key = 'feature_flag:request_alerts'), false) THEN
    RETURN;
  END IF;

  -- 3. Escalate requests still in the Inbox "new" bucket 15 minutes after intake.
  FOR job IN
    SELECT DISTINCT n.source, n.request_id FROM private.request_alert_outbox n
    WHERE n.kind = 'new'
      AND n.created_at <= now() - interval '15 minutes'
      AND n.created_at > now() - interval '6 hours'
      AND NOT EXISTS (SELECT 1 FROM private.request_alert_outbox e
        WHERE e.source = n.source AND e.request_id = n.request_id AND e.kind = 'escalation')
  LOOP
    r := private.request_alert_row(job.source, job.request_id);
    IF r IS NOT NULL AND private.request_alert_open(job.source, r->>'status') THEN
      INSERT INTO private.request_alert_outbox (source, request_id, kind, recipient)
      VALUES (job.source, job.request_id, 'escalation', '66954243332')
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;

  -- 4. Abuse budget: public forms are unauthenticated, so a spam burst must not
  --    flood the two phones or get the WhatsApp sender banned. At most 60
  --    messages per rolling hour; the rest wait (escalations first) and still
  --    expire after 6 hours.
  SELECT 60 - count(*) INTO v_budget FROM private.request_alert_outbox
  WHERE state IN ('leased', 'accepted', 'uncertain') AND updated_at > now() - interval '1 hour';
  IF v_budget <= 0 THEN RETURN; END IF;

  -- 5. Lease and return up to 20 jobs with the request details the message needs.
  FOR job IN
    SELECT q.id, q.source, q.request_id, q.kind, q.recipient FROM private.request_alert_outbox q
    WHERE q.state = 'pending' ORDER BY (q.kind = 'escalation') DESC, q.created_at, q.id
    FOR UPDATE SKIP LOCKED LIMIT least(20, v_budget)
  LOOP
    r := private.request_alert_row(job.source, job.request_id);
    IF r IS NULL OR (job.kind = 'escalation' AND NOT private.request_alert_open(job.source, r->>'status')) THEN
      -- Request deleted, or picked up between enqueue and send.
      UPDATE private.request_alert_outbox SET state = 'expired', updated_at = now() WHERE id = job.id;
      CONTINUE;
    END IF;
    v_token := gen_random_uuid();
    UPDATE private.request_alert_outbox
      SET state = 'leased', lease_token = v_token, lease_until = now() + interval '5 minutes', updated_at = now()
      WHERE id = job.id;
    job_id := job.id;
    channel := 'whatsapp';
    token := v_token;
    lead := jsonb_build_object(
      'id', job.request_id, 'source', job.source, 'kind', job.kind, 'recipient', job.recipient,
      'name', coalesce(r->>'name', r->>'full_name', r->>'guest_name', r->>'applicant_name', r->>'contact_name'),
      'phone', coalesce(r->>'phone', r->>'whatsapp', r->>'guest_phone', r->>'applicant_phone', r->>'contact_phone'),
      'email', coalesce(r->>'email', r->>'applicant_email', r->>'contact_email'),
      'subject', coalesce(r->>'subject', r->>'service_name', r->>'business_name', r->>'request_type',
                          r->>'listing_type', r->>'property_type'),
      'message', coalesce(r->>'message', r->>'notes', r->>'business_description'),
      'created_at', r->>'created_at');
    RETURN NEXT;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.claim_request_alerts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_request_alerts() TO service_role;

CREATE OR REPLACE FUNCTION public.finish_request_alert(p_id uuid, p_token uuid, p_outcome text, p_reference text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE n integer;
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('accepted', 'uncertain', 'blocked', 'rejected') THEN
    RAISE EXCEPTION 'invalid_outcome';
  END IF;
  IF p_outcome = 'accepted' AND (nullif(btrim(p_reference), '') IS NULL OR length(p_reference) > 200) THEN
    RAISE EXCEPTION 'reference_required';
  END IF;
  UPDATE private.request_alert_outbox
    SET state = CASE WHEN p_outcome = 'rejected' THEN 'blocked' ELSE p_outcome END,
        lease_token = NULL, lease_until = NULL,
        provider_reference = CASE WHEN p_outcome = 'accepted' THEN p_reference ELSE NULL END,
        updated_at = now()
    WHERE id = p_id AND state = 'leased' AND lease_token = p_token AND lease_until >= now();
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n = 1;
END $$;
REVOKE ALL ON FUNCTION public.finish_request_alert(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_request_alert(uuid, uuid, text, text) TO service_role;
