# Focus catalogue recovery — 2026-12-02

Repository: pavel949/myuno. Base: 4a04dc3df0a8a415d9c8d01d338ba9a0d0de2aae.

## Problem and change

The unfinished Lovable change filters hidden service tiles and maps legacy discovery URLs to existing catalogue categories. It was already committed on main despite the final chat summary describing it as uncommitted. Preserve that work and the earlier cleanup; no further feature or asset deletion is included.

Four reproduced test failures assumed the full catalogue while the default focus mode was on. Keep every full-surface assertion with an explicit mode, and add focused cases for every active returned category, including genuinely empty ones. Do not restore hidden tiles just to satisfy outdated tests.

An additional regression reproduced a product defect: changing the shared focus flag left the mounted service catalogue stale. ServicesIndex now subscribes to the existing store; its projection receives the current snapshot. Disabling focus restores the original categories, while enabling it hides them without broadening a selected category or replacing its URL. Hidden-route redirects also preserve existing opaque journey state and replace history exactly once. Existing booking/appointment routes remain exempt.

A second regression showed that the static search index permanently lost categories when it was built with focus on. Build complete metadata independently of the flag, filter category admission at search time, and project only the currently visible service children. The on/off/on test fails before the repair and passes afterward. The original full-catalogue destination contract now explicitly tests full mode, with additional focused assertions.

The existing isolated service fixture now explicitly selects the full surface for its original acceptance matrix. A separate focused matrix uses the actual component and existing focus store. It verifies RU/EN/TH, 320/1440px, light/dark themes, mounted flag changes, selected URL retention, Back/Forward, reset context and no horizontal overflow. All browser traffic is intercepted; no hosted backend or real requests are used. The additional matrix is required in the existing design workflow; old scenarios remain intact. The original situation-navigation fixture also lacked the two optional readers added by SituationGuide; explicit empty synthetic guide datasets retain the actual component and all transfer/yacht/unknown-destination assertions without invoking the backend.

## Local evidence

- Baseline: 4 failed / 145 passed in the five selected test files.
- New mounted-store regression failed before the product fix.
- Final selected unit/integration set: 186 passed across five files.
- Focused browser matrix: 12/12 passed, with screenshots inspected at mobile and desktop widths.
- Related catalogue/search/LifeOS tests: 62 passed; one further test reaches an environment-only `spawnSync node EPERM` at its final generator subprocess. The unchanged generator separately passes its direct `--check` command (69 identities); native CI must execute the whole test.
- TypeScript and changed-source ESLint passed; Python/workflow syntax passed.
- Standard production build passed with synthetic loopback configuration and network denial. Build-time public-data prerendering was skipped because no backend was supplied; this does not validate live prerendered inventory or production configuration.
- Design audit: 0 new/structural findings. Route/adoption registers regenerated from current source; the accepted baseline was not weakened.

Full-catalogue browser and final exact-head CI results are recorded in the associated PR. Local browser startup initially failed under a network-disabled command sandbox; the same offline fixture passed after ordinary browser execution was allowed. No hosted-access restriction was bypassed.

## Boundaries

No SQL, Edge function, authorization, credential, billing, business-data or production hosting changes. Synthetic build-generated version/MCP changes were restored and are excluded. Compilation, tests and source evidence do not prove real enquiry delivery, availability, payments, or a full database restore. No new Lovable agent request or purchase was made.

## CI continuation: retained acceptance infrastructure

The first native run exposed additional pre-existing drift from cleanup and accepted navigation updates. Restored three still-imported Python helpers byte-for-byte from the pre-cleanup source: `computed_text_contrast.py`, `public_wide_map_fixture.py`, and `ds_insurance_transport_guard.py` (verified against c9e47b08133de6c449995ce385c852ce94d0da54). Their original contrast thresholds, synthetic map data and denying proxy rules remain unchanged. Python peer imports are live dependencies, even when the importing text omits `.py`.

The yacht fixture now provides the synthetic shared-list reader consumed by the real filter. Native detail-link selectors replace a retired CSS class, and the geometry check asserts the accepted shared two-column narrow/four-column desktop grid, including non-overlap. No product CSS, cards, catalogue reader or count/filter/history assertion was removed. The header still requires all six partner destinations; its experience entry matches the accepted `/list-with-us?offer=experience` route. Six actual listing-hook entry tests cover the four canonical offers, rejection of the obsolete plural parameter, and saved-draft continuation, without backend access.

The CMS price-editing fixture isolates telemetry, whose import otherwise attempted unmodelled authentication. Its actual synthetic write/read assertions remain unchanged. Full service route scenarios explicitly select full mode and retain every Fast Track assertion; a focused route case independently requires the hidden tile to stay absent. Actual lazy page modules load in test setup before interaction timing, preventing a timed-out asynchronous act from polluting later cases; neither the interaction timeout nor the actual registry/Router/page assertions are relaxed.

Local continuation evidence: all 43 selected unit/integration tests passed together; 16 yacht/flower browser cases, all 76 header states and all 150 design states passed. TypeScript and changed-test ESLint passed. The earlier cold-import timeout was a failed observation, diagnosed and repaired in setup rather than waived. Final complete CI remains tied to the associated PR head. No merge, hosting publication, migrations, Edge deployment, purchases or live requests were performed.
