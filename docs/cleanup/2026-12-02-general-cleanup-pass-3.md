# General cleanup, pass 3 — 2026-12-02

Owner request: remove everything that is provably unused while the app keeps working. No publication, deployment, database write or permission change. Database was read only (SELECT).

## Outcome (tracked file content, before this report)

5,534 files / 64,426,435 bytes → 5,355 files / 55,378,152 bytes (−9,048,283 bytes, −14.0%).

## Removed (all in `myuno-cleanup-backup-2026-12-02-part3.zip`, project Files, SHA-256 verified)

- 141 photos, 8,704,821 bytes: `public/catalog/flowers` (59 of 60), `public/catalog/vehicles` (39 of 40), `public/experience-covers` (26 of 27), `public/vehicles` (2), `public/catalog/transfers/*.webp` (15).
  Evidence: file name appears nowhere in `src`, `supabase/functions`, `scripts`, `e2e`, `index.html`, Vite/Vercel config, sitemaps or `public/bible`; no code builds these paths; and no row of any `public` table contains the path (every table was searched as text, including `view_history` and `analytics_events`). Files named by a row or by code were kept: all `catalog/experiences`, `catalog/sudara`, `yachts`, transfer JPEGs, `flowers/pink-garden-roses.webp`, `vehicles/honda-wave-110.jpg`.
  Not covered by this evidence: links held outside the app (search-engine image results, old messages). Those URLs now return 404.
- 30 `scripts/qa` files, 133,232 bytes: referenced by no workflow, package script, document, other script or test.
- Root `audit/` folder, 8 files, 94,360 bytes: referenced nowhere.
- `docs/design-system/audit-baseline.json` ratcheted with the audit's own `--ratchet-baseline` (removals only): 621 already-resolved entries dropped, 795,559 → 679,689 bytes. The guard is unchanged for remaining entries and still reports 0 new findings.

## Checked and deliberately kept

- `src`: `knip` reports 0 unused files after the earlier dead-code passes. It lists 1,299 unused exports and 489 unused types; removing them is code editing, not file cleanup.
- `@lovable.dev/vite-plugin-dev-server-bridge`, `@lovable.dev/vite-plugin-hmr-gate`: flagged by `knip` but imported by `.lovable/vite.config.ts`. `drizzle-orm`: kept with `drizzle-kit`/`drizzle.config.ts`.
- 94 `scripts/qa` files (867 KB) referenced only by documents, 71 referenced by CI/code: kept.
- `design/brand/myuno-app-icon-master.png` (1.4 MB): input of `scripts/generate-app-icons.mjs`.
- `public/map-glyphs`, `public/icons`, `public/fonts`: loaded by computed names or by the installable app.
- Both lockfiles, migrations, `drizzle/`, `docs/canonical`, `docs/hardening`, `docs/security`, `docs/convergence`, `.agents`, `.cursor`.

## Verification

- Browser, guest, 1280 px and 384 px: `/`, `/flowers`, `/transport`, `/transport/airport-transfer`, `/transfer`, `/experiences`, `/yachts`, `/services`, `/property` — no same-origin request failed, no broken same-origin image, no page error.
- `bun run design:check`: 0 new/structural, 0 resolved entries left.
- Focused Vitest and Node tests listed in the commit; full suite not rerun.
