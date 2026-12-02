# Historical function source archive

On 2026-12-02, the owner-approved repository cleanup moved the 26 remaining archived function source files into `myuno-cleanup-backup-2026-12-02.zip` in project Files. The archive contains the original README and checksum manifest. The earlier usage investigation remains at `docs/audits/edge-functions-usage.md`.

**No deployed function was deleted, changed or redeployed.** Archived source is not evidence of runtime retirement: external webhooks may still invoke deployed functions. Removing a deployment requires a separate invocation audit and explicit approval.

To recover source, extract the selected `supabase/functions/_archive/<name>/index.ts` entry to its original path. Restoration of source alone does not deploy or authorize a function.
