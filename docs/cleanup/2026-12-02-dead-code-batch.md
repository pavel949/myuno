# Cleanup batch — 2026-12-02

Owner-approved (Pavel). Commit `c1e273c97`. Rollback: `git revert` of that commit; no database, edge-function or settings change.

## Removed
- Root notes moved to `archive/2026-12-02-root-notes/` (`TODO.md`, `design-qa.md`, `myuno-design-ux-audit-2026-11-14.md`).
- `scripts/sql-batches/` (copies of already-applied January 2026 migrations kept in `supabase/migrations/`), `public/auth-vercel-mockup.png` (no in-repo reference).
- 28 components/hooks with no runtime importer (admin catalog tabs, `MCCFunnelsTab`, `LaunchSwitch`, unused newbuild tabs and hooks, `components/staff/*`, `ui/breadcrumb`, team sheets, `SaveOffplanSearchDialog`); their `vi.mock` lines removed.
- 5 unrouted pages with no importer: `AdminNewbuildsConsole`, `NewDevelopmentsLanding`, `OwnerReviews`, `PropertyManage`, `PropertyMap`; 28 unmounted `pageRegistry` exports (embedded tabs are imported directly by their workspaces).
- Direct deps `workbox-{cacheable-response,core,expiration,precaching,routing,strategies}`; they stay transitive through `workbox-build`. Built `sw.js` and `workbox-*.js` are byte-size identical before/after.

## Kept
- `useAdminAnalytics`, PWA `InstallBanner`/`MobileInstallSheet`, `readOperationalScope` — per 2026-10-25 ledger.
- `PropertyIndex`, `AdminControlCenter` — unrouted but covered by tests and `scripts/qa`.
- `drizzle-orm`, `supabase/functions/_archive/` — not in scope.

## Measured
| | Before | After |
|---|---|---|
| Tracked files / bytes | 6,417 / 79,815,463 | 6,364 / 77,525,196 |
| `src` TS/TSX lines | 579,436 | 573,572 |
| Build output without maps | 45,636,285 B | 45,294,084 B |
| JS chunks / bytes / gzip | 2,505 / 18,833,202 / 6,184,913 | 2,473 / 18,643,045 / 6,112,438 |

Checks: typecheck clean, `design:check` 0 new findings, 54 of 55 affected test files pass (`NewbuildPriceEditing` fails to start, as before). Full suite not run.
