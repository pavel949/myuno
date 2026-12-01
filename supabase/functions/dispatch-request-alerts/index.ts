// Request alerts dispatcher. Activation: docs/hardening/request-alerts/README.md.
// Admission is the scheduler secret (x-scheduler-secret), checked before any
// privileged client exists; gateway JWT verification is disabled for this
// endpoint only (supabase/config.toml).
import { createServiceClient } from '../_shared/supabase.ts';
import { createRequestAlertRuntime } from '../_shared/request-alerts.mjs';

Deno.serve(createRequestAlertRuntime({
  schedulerSecret: Deno.env.get('REQUEST_ALERTS_SCHEDULER_SECRET'),
  createServiceClient,
  providerConfig: { ultraInstance: Deno.env.get('ULTRAMSG_INSTANCE'), ultraToken: Deno.env.get('ULTRAMSG_TOKEN') },
}));
