# myUNO production readiness — 2026-11-30

## Decision and score

**Approximately 65/100 for a commercial launch with manual payments. A limited supervised pilot remains conditional on verified operator handoff; full operational GO is not established.** This is an expert readiness score with explicit weights, not a measured percentage of completed features. Unknown operational facts do not count as accepted gates. Online payment automation is outside this launch scope, as agreed by the owner.

| Area | Weight | Score | Weighted points | Evidence and remaining limits |
|---|---:|---:|---:|---|
| Public discovery and UX | 25% | 80 | 20 | 56 live core/landing route/viewport states and four live catalogue journeys, no page exceptions or horizontal overflow; prior isolated journeys. Real bookings and every authenticated role are not covered by these reads. |
| Request handling and CRM | 25% | 50 | 12.5 | Canonical help intake, CRM Inbox and reviewed two-recipient outbox code exist. New concierge queue, claim RPC and dispatcher remain absent in production. Actual receipt→operator→fulfilment acceptance is open. |
| Data boundaries and security | 20% | 70 | 14 | RLS enabled on six inspected critical tables, customer execution revoked for both unchecked wallet functions, booking overlap exclusion present. Isolated policy tests are available. Live cross-tenant/operator acceptance remains open. |
| Code and release checks | 15% | 80 | 12 | Reproducible checks and rollback plans; audit fixes restore the design build gate. CI and current deployment must be tracked separately from source presence. |
| Operations and recovery | 15% | 40 | 6 | Existing production hosting and version endpoint; source rollback procedures. Successful database restoration, alert delivery, current operating SLA and end-to-end notification acceptance remain unverified. |
| **Total** | **100%** | | **64.5 ≈ 65** | **Operational blockers override the average.** |

This score stays capped while requests cannot be proven to reach the responsible team and recovery is untested. An automated checkout is not required for this manual-payment pilot; reliable intake, operator access and recovery are.

## Current evidence

- GitHub `main` inspected at `4125861e1119716bc0850cee5547942084b13a86`; Lovable reports that source commit and project `ready`. At audit start the runtime version endpoint reported build `2026-11-27T12:55:33.337Z`, branch `master`, without a runtime commit SHA. That does not prove which current source changes are serving; source and runtime observations remain separate.
- Anonymous read-only Chromium, 390 and 1440 CSS pixels: home, property entry/buy/browse, services, experiences, discovery, contacts, support, VIP concierge, bookings and account. All 24 states returned HTTP 200 with rendered headings and no page exceptions/overflow. Bookings correctly redirected to authentication. Details are in [public-smoke.json](public-smoke.json).
- Separate deployment-gap checks found `/discover/leisure/celebration` and `/discover/arrival/first_day` rendering the app’s “Page not found” page at both widths, despite existing source routes and active database scenarios. See [scenario-smoke-before.json](scenario-smoke-before.json). These four states are not included among the 24 core-route passes. Their repair requires a verified release of the current source; it is not established by the provider’s latest-commit metadata.
- Additional live reads: 16 partner/property/service/information landings × two widths passed (32 states), recorded in [landing-smoke.json](landing-smoke.json). Four live services/experiences journeys selected a real category/group, preserved it in the URL, returned with browser Back and persisted a search query in the URL without page exceptions; see [catalog-journeys.json](catalog-journeys.json). The initial test selector assumed category links; inspected UI uses category buttons for in-place filters, so the diagnostic was corrected before assessing these journeys.
- All non-read requests were blocked during browser inspection. `get_all_currency_rates` (a read RPC using POST) was also blocked, so exchange-rate/converted-price behavior is not certified by this run. No form submission, booking, payment, fulfilment or staff CRUD was performed. Emulated widths are not physical-device testing.
- Read-only database metadata: RLS enabled for `crm_contacts`, `crm_tasks`, `help_requests`, `orders`, `profiles`, `property_bookings`. `pay_from_wallet_atomic` and `topup_wallet_atomic` are not executable by `anon` or `authenticated`. `property_bookings_no_overlap` exclusion exists. Presence of these controls is not proof that every live policy is correct.
- `concierge_crm_route` is configured. `private.concierge_notification_outbox` and `public.claim_concierge_notifications()` are absent. No production migration, dispatch or test message was attempted.
- Backup storage metadata: both inspected buckets are private. `database_export_16_11_26` contains one object created 2026-11-16; `mc-backups` is empty. This confirms an older stored export, not a fresh automated database backup or a successful restore. Managed provider backups may exist separately; their configuration is unverified.
- A read-only Lovable configuration inspection was refused because workspace credits are exhausted. Provider credentials, scheduler admission/configuration and successful backup restoration remain UNKNOWN. Credits can be managed at https://lovable.dev/settings/billing; no new activation permission is required for the already-authorized concierge release.
- Readiness dashboard observations largely date to November 19–23; their open gates were treated as historical leads, not current proof of failure or success.

## Defects repaired in this tranche

1. **Unsafe category destination normalization:** `taskCategoryPath` accepted slash/backslash or control-character paths that browsers can normalize into another destination. It now validates same-origin normalized paths, rejects unsafe raw/decoded characters and retains legitimate local queries/fragments.
2. **Unknown categories activating the flower list:** plain-object lookup admitted inherited keys (`constructor`, `__proto__`, `toString`). An explicit `Map` preserves UNKNOWN for unregistered sources.
3. **Task/scenario mismatch:** route changes could retain a task from the previous Life OS scenario and combine it with the next scenario's request metadata. Selection is now bound to scenario and task IDs and resolved against the current task list.
4. **Production build gate failure:** current main introduced `max-w-xs` in the Life OS structure search field, violating the authored geometry rule. The field now follows the available form width and wraps on mobile. The rule/baseline was not relaxed.
5. **Stale source inventories:** refreshed route and primitive adoption registers against the actual current graph; counts remain source evidence, not a claim of runtime verification.

6. **Browser fixture interface drift:** the services discovery fixture did not export the new `useLifeScenarios` / `scenarioSlug` interface consumed by the actual situation page. Its synthetic empty-scenario dataset now models that interface; production components and acceptance assertions remain unchanged.

7. **Homepage fixture provider drift:** the homepage now consumes a React Query feature flag, but the anonymous gallery fixture did not provide its query context. The fixture now supplies the real QueryClientProvider and a fresh synthetic `home_v2=false` cache entry, retaining the actual flag hook, six-gallery assertions, all languages/viewports and the guard that forbids production data access.

8. **Homepage expectations lagged accepted design:** the gallery fixture still required a sticky desktop search panel and the old Russian “Услуги” label. Accepted commits `96e13afdd542939221a00214001f2a803e7e01fa` and `00924ea2c046becef84f6dac85fe564673c3c721` deliberately made the panel scroll away and renamed the entry to “Сервисы”. The test now verifies normal panel scrolling without content overlay and the current label, preserving navigation, search, date, filter and gallery assertions. No production CSS was reverted.

9. **Map attribution sanitizer vulnerability:** the dependency audit found GHSA-jrc7-96c5-q579 in MapLibre 5.24.x. MapLibre is pinned to the first patched release, 6.4.1, with namespace imports for its ESM API, matching real-map fixtures and both lockfiles. A new regression exercises the actual library attribution control against adjacent malicious attributes for custom and source attributions, retaining safe attribution links. Compatible npm lock updates reduced the production-dependency audit from 28 affected dependency entries (one critical, twelve high) to 17 (zero critical, two high). Counts include inherited dependency effects, not seventeen distinct exploitable production flaws. See [dependency-audit.json](dependency-audit.json). This is candidate-source evidence until release verification.
The full design-convergence fixture also retained a two-group layout assertion after accepted `1fb7e3608` removed the homepage rental-duration chips. It now explicitly requires their absence and checks the remaining marketplace group stays within the form, preserving six-control alignment and all contrast/theme/rebrand assertions.

No changes to auth/RLS, production schema, money, inventory, canonical request ownership or notification recipients. The new tests use synthetic data; there are no production business QA writes.

## Remaining acceptance gates

1. **Concierge operations:** after deployment access is restored, complete the already-reviewed coordinated activation: checked CRM projection, independently tracked copies to both approved WhatsApp numbers, protected scheduler secret and provider configuration. Verify acceptance separately from delivered/read status; never blindly replay uncertain jobs. See [rollout and rollback](../../hardening/concierge-crm-routing/README.md).
2. **Recovery:** demonstrate restoration of a current export/backup into an isolated database and record integrity checks and restoration duration. A downloaded export or enabled backup option alone does not establish recoverability.
3. **Operator and tenant acceptance:** on the exact deployed version, confirm admitted operator access, CRM follow-up, handoff/fulfilment and unauthorized-role denial. Use a controlled authorized real case; do not create synthetic production business transactions.
4. **Dependency residuals:** two high affected entries are the Lovable MCP package and its pinned MCP SDK; inspect the generated Edge/runtime dependency separately before any coordinated provider upgrade. Remaining moderate/low findings include route/tool/PWA dependency chains. No blanket `npm audit fix --force`, unsupported SDK override, or downgrade of PWA tooling was applied. A clean browser build does not certify these server/tool chains.
5. **Release evidence:** require green checks for the final source head, a completed Lovable edit, fresh served assets and read-only observation of the changed route. A provider `ready` flag or accepted publish request alone is insufficient.

## Verification receipt

Local verification: 582 test files / 6,221 tests passed with isolated PostgreSQL and network denial. Final targeted path/prototype/context regressions passed (17 tests); the wider navigation group passed 34 tests. TypeScript passed, authored lint has zero errors, design audit has zero new/structural findings. Production build passed after the geometry fix; the final source build is checked again before release. Final full-suite, typecheck, build, lint, CI and publication results are recorded in the associated PR and release receipt; pending stages are not represented as completed.

Isolated homepage matrix after fixture alignment: EN 11 checks, RU 8, TH 8; each language covers 320, 360, 375, 390, 430, 768, 1440 and 1920 CSS pixels, with three additional shared read-state checks in EN. All passed with production database access forbidden.

Security-preserving map rollback: retain MapLibre ≥6.4.1; do not revert to the vulnerable 5.x sanitizer. If an integration failure appears, preserve the existing unavailable-map/list fallback and fix forward. No production MCP handler changes are part of this dependency tranche.

Actual-library regression reproduced the vulnerable baseline: MapLibre 5.24.0 leaves adjacent `ontoggle` present; the 6.4.1 custom/source cases pass. Full dependency audit (including development tools) still reports 34 affected entries, including critical Vitest/tinypool toolchain findings; those tools are not part of the static production bundle. Do not expose test/UI servers or treat the production-only audit as a clean full-tree audit. A major test-runner migration remains separate from this map fix.

MapLibre 6 integration checks also exposed its separate worker asset requirement. The production map now imports the real worker through Vite `?worker&url`; both isolated map fixtures compile/serve that same installed worker with no backend access. The original map timeout remains a failed observation until final-head WebGL CI passes; no timeout or geography assertion was relaxed. The map group passed 55 tests after this fix. The compatible-dependency full suite passed 583 files / 6,223 tests before the worker wiring fix; final-head CI verifies the complete candidate.
Navigation fixture drift from accepted `00924ea2c` is also repaired: all 76 consumer-header states pass with the current “Сервисы” label and all six exact partner destinations including `/list-with-us`. The combined layout fixture now checks “Заявки / Requests / คำขอ” at unchanged `/bookings`, preserving bounds and sticky/header assertions. No application navigation labels or destinations were reverted.

The wide public layout fixture also compiles/serves the installed module worker explicitly, rather than letting esbuild treat Vite’s `?worker&url` import as executable worker code. Its actual-map-ready assertions remain intact. The final-head remote wide-layout result remains pending.
