-- Extend PR #383 without rewriting the applied migration.
-- Only genuine management requests are intake; personal invitations and ownership
-- transfers are not operator leads. Acknowledgement does not grant property access.
ALTER TABLE private.request_alert_outbox DROP CONSTRAINT IF EXISTS request_alert_outbox_source_check;
ALTER TABLE private.request_alert_outbox ADD CONSTRAINT request_alert_outbox_source_check CHECK (source IN (
  'property_inquiries', 'service_orders', 'listing_applications', 'partner_applications',
  'consultation_requests', 'nb_leads', 'help_requests', 'property_management_requests', 'lead_magnet_submissions'));

ALTER TABLE public.property_management_requests ADD COLUMN IF NOT EXISTS inbox_acknowledged_at timestamptz;
CREATE POLICY "Platform admins read management intake" ON public.property_management_requests
  FOR SELECT TO authenticated USING (request_type = 'request_management' AND public.has_role(auth.uid(), 'admin'));

-- The ordinary owner/recipient UPDATE policy must not be able to suppress SLA.
CREATE OR REPLACE FUNCTION private.guard_management_inbox_ack() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.inbox_acknowledged_at IS NOT NULL THEN RAISE EXCEPTION 'ack_server_only' USING ERRCODE = '42501'; END IF;
    ELSIF NEW.inbox_acknowledged_at IS DISTINCT FROM OLD.inbox_acknowledged_at THEN
      RAISE EXCEPTION 'ack_server_only' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.guard_management_inbox_ack() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_management_inbox_ack BEFORE INSERT OR UPDATE OF inbox_acknowledged_at ON public.property_management_requests
  FOR EACH ROW EXECUTE FUNCTION private.guard_management_inbox_ack();

CREATE OR REPLACE FUNCTION public.acknowledge_management_inbox(p_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  UPDATE public.property_management_requests SET inbox_acknowledged_at = now()
    WHERE id = p_id AND request_type = 'request_management' AND status = 'pending' AND inbox_acknowledged_at IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n = 1;
END $$;
REVOKE ALL ON FUNCTION public.acknowledge_management_inbox(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.acknowledge_management_inbox(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_management_request_email(p_id uuid) RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT u.email::text FROM public.property_management_requests r JOIN auth.users u ON u.id = r.requester_id
    WHERE r.id = p_id AND r.request_type = 'request_management');
END $$;
REVOKE ALL ON FUNCTION public.admin_management_request_email(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_management_request_email(uuid) TO authenticated;

-- Untrusted public inserts (including the B2B form) cannot pretend to be a
-- mirrored lead and thereby hide from Inbox; only the service can set the link.
CREATE OR REPLACE FUNCTION private.guard_magnet_mirror_link() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.nb_lead_id IS NOT NULL THEN RAISE EXCEPTION 'mirror_server_only' USING ERRCODE = '42501'; END IF;
    ELSIF NEW.nb_lead_id IS DISTINCT FROM OLD.nb_lead_id THEN
      RAISE EXCEPTION 'mirror_server_only' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.guard_magnet_mirror_link() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_magnet_mirror_link BEFORE INSERT OR UPDATE OF nb_lead_id ON public.lead_magnet_submissions
  FOR EACH ROW EXECUTE FUNCTION private.guard_magnet_mirror_link();
CREATE POLICY "Magnet public intake starts unlinked" ON public.lead_magnet_submissions AS RESTRICTIVE
  FOR INSERT TO anon, authenticated WITH CHECK (nb_lead_id IS NULL AND status = 'new' AND (user_id IS NULL OR user_id = auth.uid()));

CREATE OR REPLACE FUNCTION private.request_alert_open(p_source text, p_status text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE p_source
    WHEN 'help_requests' THEN p_status = 'new'
    WHEN 'service_orders' THEN p_status = 'pending'
    WHEN 'listing_applications' THEN p_status = 'pending'
    WHEN 'property_management_requests' THEN p_status = 'pending'
    WHEN 'lead_magnet_submissions' THEN p_status = 'new'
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
    IF v_source = 'property_management_requests' AND (v_row->>'request_type' IS DISTINCT FROM 'request_management' OR v_row->>'inbox_acknowledged_at' IS NOT NULL) THEN RETURN NEW; END IF;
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


CREATE TRIGGER request_alert_property_management_requests AFTER INSERT ON public.property_management_requests
  FOR EACH ROW EXECUTE FUNCTION private.enqueue_request_alert();

-- Evaluate at transaction end, after optional mirroring. A linked submission
-- has exactly one actionable lane and one alert path: nb_leads.
CREATE OR REPLACE FUNCTION private.enqueue_unmirrored_magnet() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    IF EXISTS (SELECT 1 FROM public.lead_magnet_submissions
      WHERE id = NEW.id AND nb_lead_id IS NULL AND status = 'new') THEN
      INSERT INTO private.request_alert_outbox (source, request_id, kind, recipient)
      VALUES ('lead_magnet_submissions', NEW.id, 'new', '66630827085'), ('lead_magnet_submissions', NEW.id, 'new', '66954243332')
      ON CONFLICT DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'request_alert_enqueue_failed source=lead_magnet_submissions id=% sqlstate=%', NEW.id, SQLSTATE;
  END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.enqueue_unmirrored_magnet() FROM PUBLIC, anon, authenticated, service_role;
CREATE CONSTRAINT TRIGGER request_alert_lead_magnet_submissions AFTER INSERT ON public.lead_magnet_submissions
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION private.enqueue_unmirrored_magnet();

-- The validated Edge Function is the only caller. Persist first; a mirror failure
-- rolls back only its subtransaction, leaving the original submission actionable.
CREATE OR REPLACE FUNCTION public.submit_magnet_with_mirror(p_submission jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_input public.lead_magnet_submissions%ROWTYPE;
  v_id uuid; v_nb uuid; v_project uuid; v_developer uuid; v_title text;
BEGIN
  v_input := jsonb_populate_record(NULL::public.lead_magnet_submissions, p_submission);
  SELECT title_en INTO v_title FROM public.lead_magnets WHERE id = v_input.magnet_id AND slug = v_input.magnet_slug AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'magnet_not_active'; END IF;
  INSERT INTO public.lead_magnet_submissions (
    magnet_id, magnet_slug, context_type, context_slug, context_payload, full_name, email, phone, whatsapp,
    preferred_channel, persona, language, utm_source, utm_medium, utm_campaign, utm_content, utm_term, referer,
    landing_path, user_id, score, status)
  VALUES (v_input.magnet_id, v_input.magnet_slug, v_input.context_type, v_input.context_slug, coalesce(v_input.context_payload, '{}'::jsonb),
    v_input.full_name, v_input.email, v_input.phone, v_input.whatsapp, v_input.preferred_channel, v_input.persona,
    v_input.language, v_input.utm_source, v_input.utm_medium, v_input.utm_campaign, v_input.utm_content, v_input.utm_term,
    v_input.referer, v_input.landing_path, v_input.user_id, coalesce(v_input.score, 20), 'new') RETURNING id INTO v_id;
  IF v_input.context_type = 'project' AND v_input.context_slug IS NOT NULL THEN
    BEGIN
      SELECT id, developer_id INTO v_project, v_developer FROM public.property_projects WHERE slug = v_input.context_slug;
      IF v_project IS NOT NULL THEN
        INSERT INTO public.nb_leads (project_id, developer_id, full_name, email, phone, whatsapp, message, source, score, user_id, status)
        VALUES (v_project, v_developer, v_input.full_name, v_input.email, v_input.phone, v_input.whatsapp,
          'Magnet: ' || v_title || ' (' || v_input.magnet_slug || ')', 'magnet:' || v_input.magnet_slug,
          coalesce(v_input.score, 20), v_input.user_id, 'new') RETURNING id INTO v_nb;
        UPDATE public.lead_magnet_submissions SET nb_lead_id = v_nb WHERE id = v_id;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'magnet_mirror_failed id=% sqlstate=%', v_id, SQLSTATE;
    END;
  END IF;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.submit_magnet_with_mirror(jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_magnet_with_mirror(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION private.request_alert_row(p_source text, p_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE v jsonb;
BEGIN
  EXECUTE format('SELECT to_jsonb(t) FROM public.%I t WHERE t.id = $1', p_source) INTO v USING p_id;
  IF p_source = 'property_management_requests' AND v IS NOT NULL THEN
    IF v->>'request_type' IS DISTINCT FROM 'request_management' THEN RETURN NULL; END IF;
    v := v || jsonb_build_object('email', (SELECT u.email FROM auth.users u WHERE u.id = (v->>'requester_id')::uuid),
      'status', CASE WHEN v->>'status' = 'pending' AND v->>'inbox_acknowledged_at' IS NOT NULL THEN 'in_progress' ELSE v->>'status' END);
  ELSIF p_source = 'lead_magnet_submissions' AND v IS NOT NULL THEN
    IF v->>'nb_lead_id' IS NOT NULL THEN RETURN NULL; END IF;
    v := v || jsonb_build_object('subject', concat_ws(' / ', v->>'magnet_slug', v->'context_payload'->>'business_name'),
      'message', coalesce(v->'context_payload'->>'note', v->>'notes'));
  END IF;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION private.request_alert_row(text, uuid) FROM PUBLIC, anon, authenticated, service_role;


-- No historical backfill. The previous claim/finish/expiry/budget/recipient
-- logic stays unchanged; request_alert_row now excludes mirrored submissions
-- and maps acknowledged management requests out of the New bucket.

-- Legacy webhook may still be installed; keep its existing enabled state and
-- exclude mirrored magnets so only PR #383 sends them.
CREATE OR REPLACE FUNCTION public.trigger_nb_lead_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  fn_url text;
  anon_key text;
BEGIN
  IF coalesce(NEW.source, '') LIKE 'magnet:%' THEN RETURN NEW; END IF;
  -- Read edge function URL + key from system_settings (set after deploy)
  SELECT value INTO fn_url FROM public.system_settings WHERE key = 'nb_lead_notify_url';
  SELECT value INTO anon_key FROM public.system_settings WHERE key = 'nb_lead_notify_anon_key';

  IF fn_url IS NULL OR anon_key IS NULL THEN
    -- Notification config missing; skip silently to not block insert
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := fn_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || anon_key
    ),
    body := jsonb_build_object('lead_id', NEW.id)
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block the insert if notify fails
  RETURN NEW;
END;
$$;


-- Hold only the new lanes until the upgraded dispatcher and atomic intake are ready.
CREATE OR REPLACE FUNCTION public.claim_request_alerts()
RETURNS TABLE (job_id uuid, channel text, token uuid, lead jsonb)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE job record; r jsonb; v_token uuid; v_budget integer; v_extended boolean;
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

  -- Independent activation gate prevents a database-first rollout from
  -- exposing unknown source labels to the previous dispatcher.
  SELECT coalesce((SELECT CASE jsonb_typeof(s.value)
      WHEN 'object' THEN (s.value->>'enabled') = 'true'
      WHEN 'boolean' THEN s.value = 'true'::jsonb
      ELSE false END FROM public.system_settings s
      WHERE s.key = 'feature_flag:request_alerts_extended'), false) INTO v_extended;

  -- 3. Escalate requests still in the Inbox "new" bucket 15 minutes after intake.
  FOR job IN
    SELECT DISTINCT n.source, n.request_id FROM private.request_alert_outbox n
    WHERE n.kind = 'new'
      AND (v_extended OR n.source NOT IN ('property_management_requests', 'lead_magnet_submissions'))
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
    WHERE q.state = 'pending'
      AND (v_extended OR q.source NOT IN ('property_management_requests', 'lead_magnet_submissions'))
    ORDER BY (q.kind = 'escalation') DESC, q.created_at, q.id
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

