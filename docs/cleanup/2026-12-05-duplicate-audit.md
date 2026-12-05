# Duplication and canonical-route audit — final source review, 2026-12-05

Repository: `pavel949/myuno`. Original audit baseline: `44885a83f8e85b1f02a6723950d53867d4023adc`. Current comparison main: `754ef91262820c4d5789fc6fcc227c4001ffb545`. This branch incorporates that main without rewriting it. No main merge, publication, production records, schema, RLS, permissions, billing or Edge deployment was performed.

## Scope and reproducibility

```
node scripts/qa/duplicate-source-audit.mjs
node scripts/qa/duplicate-source-audit.mjs --frontend-only
node --test scripts/qa/duplicate-source-audit.test.mjs
```

The TypeScript scanner examines production TS/TSX under `src` and `supabase/functions`, plus full-file CSS hashes. Test/spec/fixture folders are excluded. Function bodies need at least 70 tokens; comments/whitespace are ignored, while exact grouping retains identifiers and literal values. Identifier-normalized matches are investigation candidates, not proof of equivalence. Nested bodies can yield multiple groups for one issue. This is not a complete dead-code, security, runtime or semantic-duplication certificate, and is not an enforced CI budget.

| Metric | Original baseline | Final source |
| --- | ---: | ---: |
| Production TS/TSX files | 2,816 | 2,828 |
| Exact body groups, application + Edge | 36 | 16 |
| Exact body groups, frontend | 31 | 11 |
| Identifier-normalized candidate groups | 54 | 33 |
| Explicit casts to `any`, application + Edge | 515 | 515 |
| Explicit casts to `any`, frontend | 466 | 466 |
| Identical browser/Edge whole-file pairs | 3 | 3 |
| Route declarations | 719 | 719 |

## Source size — measured, not a speed claim

Raw UTF-8 TS/TSX/CSS under the same production roots, excluding tests/fixtures. Line counts use splitlines. Compare the current main to the final source to exclude independent main edits:

| Metric | Current main | Final source | Change |
| --- | ---: | ---: | ---: |
| Files including CSS | 2,846 | 2,857 | +11 shared modules |
| Bytes | 24,224,255 | 24,207,713 | −16,542 (−0.0683%) |
| Lines | 572,097 | 571,711 | −386 |

Against the original audit baseline (24,222,660 bytes / 572,073 lines), the change is −14,947 bytes / −362 lines; independent main updates account for the difference. Tests and audit documentation intentionally add repository code, so the whole Git repository is not claimed to shrink. No paired clean baseline/final start-bundle benchmark was established for this pass; no loading-speed improvement is claimed. Earlier loading-optimization results are separate evidence and are not credited again here.

## Final implementation

- Eight landing pages share choice markup; six also share statistics markup while retaining their own copy, SEO and destinations.
- Four category-icon maps use one safe own-property lookup; unknown/prototype names reliably receive the fallback icon.
- Repeated content-creation, settings and responsive KPI rendering is shared locally without changing provider, route, actor or role inputs.
- Public land/commercial intent/type controls share presentation. Query admission, unrelated/repeated URL parameters and page-specific filters remain with each page.
- Knowledge localization is shared between list, section and article reads. Query keys, city/published/section/slug predicates, enablement, cache policy and error/empty distinctions stay unchanged. Only article results expose `updatedAt`.
- Footer/download buttons share delayed install waiting, retaining different cancellation/fallback policies and the existing three-second deadline. Settled waits remove listeners/timers; rejected install promises yield an unsuccessful attempt.
- Vendor autocomplete shares item rendering; private reads, selection, counts and category suggestions remain unchanged.
- Map click/drag share one handler within each picker. Project and transport workflows remain separate. A discovered project-picker effect loop was fixed by depending on stable geocoder callbacks instead of a freshly allocated wrapper object.
- Authenticated/public guidebooks share appliance markup only, retaining page-owned reads and admission. Legacy problem/solution blocks share authored presentation; the decorative cross uses the semantic `text-xs` token instead of a literal 10px size.
- Three financial-planning panels share their existing THB display formatter. No price, currency conversion, financial model, settlement or ledger policy changed.
- Property/yacht calendars share only their six-week Monday-first civil-date grid. Availability, bookings, pricing and mutation paths remain separate.
- Create/edit contact forms share deterministic tag/VIP derivation; persistence and draft hydration remain separate. The navigation adapter delegates the unchanged audience predicate to the catalogue SSOT; navigation visibility does not grant domain access.

## Canonical routes

`/mc/quick-expense` is a replacement alias for `/mc/expenses/quick`; `/property/commercial/browse` and `/property/land/browse` similarly resolve to their established base catalogues. Old bookmarks remain valid, with repeated query keys, hash, router state and Back context retained. Parent layouts and guards remain intact. These are client-router redirects, not evidence of HTTP 301/308 behavior.

The four identical-path register groups are intentional parent-layout/child-index pairs: `/property`, `/developer-portal`, `/mc`, `/capital`. The apparent `/discover/:goal` overlap expands to four concrete mapped paths; generic `:code` remains a distinct fallback. Component reuse across investment tabs, persona/cluster surfaces, create/edit steps and property-scoped inventory is not treated as duplicate authority.

## Remaining exact candidates — reviewed and retained

Every remaining exact group is listed below. Retention is intentional for this cleanup; it does not assert that a future dedicated contract-tested extraction is impossible. The contact-default effect/updater and mirrored recommendation lambdas are nested counts, not separate systems.

| Group | Current source locations | Decision / required acceptance |
| --- | --- | --- |
| 1 | `src/lib/hotelQuote.ts:68`; `supabase/functions/_shared/hotel-quote.ts:68` | Intentional browser/Edge contract mirror; keep both runtime packages and parity tests. |
| 2 | `src/components/market/FlashDealsSection.tsx:101`; `src/components/market/ProductSection.tsx:81`; `src/pages/market/MarketCategoryPage.tsx:152`; `src/pages/market/MarketIndex.tsx:127` | Four cart adapters embed provider and currency assumptions. Preserve commerce policy pending dedicated cart/currency contract tests; do not silently centralize an unverified assumption. |
| 3 | `src/lib/hotelQuote.ts:127`; `supabase/functions/_shared/hotel-quote.ts:127` | Intentional browser/Edge contract mirror; keep both runtime packages and parity tests. |
| 4 | `src/lib/real-estate/relatedProperties.ts:6`; `supabase/functions/_shared/related-properties.ts:6` | Intentional browser/Edge ranking/allowlist mirror, including nested candidate bodies; parity test added. |
| 5 | `src/pages/admin/AdminRestaurants.tsx:230`; `src/pages/admin/AdminServices.tsx:282` | Translation callbacks own different editor state and command lifecycles. Shared translation transport already exists; further form orchestration needs editor/retry acceptance. |
| 6 | `src/components/admin/BusinessCardScanButton.tsx:123`; `src/components/admin/data-import/BusinessCardScanner.tsx:84` | File/camera callbacks close over separate preview, scanner, extraction and cleanup lifecycles. Camera/OCR integration not exercised; retain pending device/cancellation tests. |
| 7 | `src/components/owner/contacts/CreateContactSheet.tsx:105`; `src/components/owner/contacts/EditContactSheet.tsx:144` | Catalogue-default normalization in create/edit drafts, plus its nested updater. Preserve each hydration lifecycle until metadata changes and unsaved-draft recovery are covered. |
| 8 | `src/components/admin/BusinessCardScanButton.tsx:183`; `src/components/admin/data-import/BusinessCardScanner.tsx:142` | File/camera callbacks close over separate preview, scanner, extraction and cleanup lifecycles. Camera/OCR integration not exercised; retain pending device/cancellation tests. |
| 9 | `src/pages/Bookings.tsx:341`; `src/pages/Bookings.tsx:353` | Same local history reducer occurs inside separate realtime branches with replay gates and highlighting. Preserve until stream/reconnect/interleaving regression coverage can certify extraction. |
| 10 | `src/components/owner/contacts/CreateContactSheet.tsx:107`; `src/components/owner/contacts/EditContactSheet.tsx:146` | Catalogue-default normalization in create/edit drafts, plus its nested updater. Preserve each hydration lifecycle until metadata changes and unsaved-draft recovery are covered. |
| 11 | `src/hooks/useVendor.ts:701`; `src/hooks/useVendor.ts:756` | Async analytics paths share an accumulator but differ in cancellation/mount handling. Preserve revenue/rating semantics pending analytics reconciliation tests. |
| 12 | `src/pages/owner/CrmDashboardPage.tsx:253`; `src/pages/owner/SalesPipeline.tsx:331` | Small workflow-local type-chip renderer; page filter state and allowed-type lists remain owned by their workflows. A new generic API would add coupling without eliminating a domain rule. |
| 13 | `src/lib/real-estate/relatedProperties.ts:9`; `supabase/functions/_shared/related-properties.ts:9` | Intentional browser/Edge ranking/allowlist mirror, including nested candidate bodies; parity test added. |
| 14 | `src/lib/real-estate/relatedProperties.ts:17`; `supabase/functions/_shared/related-properties.ts:17` | Intentional browser/Edge ranking/allowlist mirror, including nested candidate bodies; parity test added. |
| 15 | `src/hooks/useExternalCalendars.ts:112`; `src/hooks/useExternalCalendars.ts:140` | Identical invalidation keys belong to distinct mutation-success lifecycles and actor-bound closures. Preserve until connect/disconnect invalidation contracts are tested together. |
| 16 | `src/hooks/useAdminTickets.ts:349`; `src/hooks/useTickets.ts:161` | Admin and customer message reads sit behind separate access/lifecycle contracts. Preserve until private-note, actor and error/empty semantics can be tested together; no authority changes in this cleanup. |

## Identifier-normalized review

The 33 normalized groups include the 16 exact groups above plus these 17 non-exact groups. Renaming identifiers can erase property keys, setters, entity writers and route targets, so these are not deletion candidates by count alone. The Kids/Wedding match found in this review now reuses the existing landing choices; no new abstraction was introduced for it.

| Group | Source locations | Source distinction / decision |
| --- | --- | --- |
| 1 | `src/pages/admin/AdminClinics.tsx:46`; `src/pages/admin/AdminGyms.tsx:44`; `src/pages/admin/AdminSalons.tsx:42`; `src/pages/admin/AdminVehicles.tsx:44` | Entity-specific CRUD hooks/methods and configuration. Existing AdminVerticalCRUD already shares the UI; thin adapters retain each entity write contract. |
| 2 | `src/pages/admin/AdminInsurance.tsx:165`; `src/pages/admin/AdminPharmacies.tsx:142`; `src/pages/admin/AdminStores.tsx:143` | Submit callbacks call different entity create/update writers. Same control flow does not make the persisted entity/schema interchangeable. |
| 3 | `src/pages/landings/ClusterLandingPage.tsx:209`; `src/pages/landings/PersonaLandingPage.tsx:199` | Cluster/persona cards use different context-bearing href composers. LandingActionLink already owns shared admission/link behavior; retain page-owned context. |
| 4 | `src/components/owner/tasks/UnifiedTaskHub.tsx:483`; `src/components/owner/tasks/UnifiedTaskHub.tsx:505` | CRM and operational task selectors use different task config, labels and state setters. Do not unify their task taxonomies. |
| 5 | `src/components/routing/NewbuildLegacyRedirects.tsx:19`; `src/components/routing/NewbuildLegacyRedirects.tsx:39` | Project versus developer legacy resolution uses different hooks, entity IDs and canonical destinations. Preserve the separate redirect contracts. |
| 6 | `src/hooks/useMcOnboarding.ts:81`; `src/hooks/useMcOnboarding.ts:97` | Dismissal and completion update different onboarding fields and represent different user decisions. |
| 7 | `src/hooks/useDealScheduledActivities.ts:96`; `src/hooks/useDealScheduledActivities.ts:114` | Completion and cancellation write different activity lifecycle fields. Normalizing their identifiers erases a material state transition. |
| 8 | `src/pages/invest/InvestmentHubShell.tsx:107`; `src/pages/invest/InvestmentHubShell.tsx:178` | Role/goal cards versus rule/description cards display different content structures; small local presentation is retained without a generic coupling API. |
| 9 | `src/components/vendor/PayoutMethodsSection.tsx:280`; `src/components/wallet/PaymentMethodsSection.tsx:194` | Payout destinations and customer payment methods are separate financial domains, cards and deletion/default actions. |
| 10 | `src/components/transport/TransportFilterSidebar.tsx:101`; `src/components/transport/TransportFilterSidebar.tsx:116` | Transmission and fuel-type selectors update distinct filter facets. The existing toggle helper is shared; keep each facet explicit. |
| 11 | `src/components/property/canonical-form/CanonicalPropertyForm.tsx:342`; `src/hooks/useChannelHealth.ts:364` | False semantic match: utility-price form projection and booking-conflict projection have unrelated field meanings. |
| 12 | `src/pages/landings/ClusterLandingPage.tsx:331`; `src/pages/landings/PersonaLandingPage.tsx:443` | Cluster and persona entry pages resolve different route params, live-admission rules and page types. |
| 13 | `src/hooks/useFinancialPlanning.ts:111`; `src/pages/owner/FinancialPlanning.tsx:86` | Monthly financial-plan accumulators differ only in local variable names, but their data scope and date/month semantics need dedicated planning reconciliation/civil-date tests before extracting a common financial calculation. |
| 14 | `src/components/owner/documents/AILegalAssistant.tsx:132`; `src/pages/mc/MCHelpPage.tsx:301` | Legal-assistant and MC-help streaming closures update separate conversation histories and have distinct request/cancellation contexts; retain pending stream-isolation tests. |
| 15 | `src/lib/taxonomies/districts.ts:34`; `src/lib/taxonomies/sharedList.ts:57` | District and general shared-list labels use different key resolvers/aliases. Keep resolver semantics rather than treating equal display fallback as full equivalence. |
| 16 | `src/hooks/investment-hub/useInvestmentHub.ts:52`; `src/hooks/useChannelHealth.ts:220` | False semantic match: investment DTO and booking-conflict DTO project unrelated entities. |
| 17 | `src/pages/admin/AdminBulkPublish.tsx:53`; `src/pages/admin/AdminBulkPublish.tsx:84` | Bulk-publication projections map different entity title/location fields. Keep each source entity projection explicit. |

## Verification and practical limits

- 337 focused Vitest tests across 25 files passed on the final production source, covering real page/component entry points with synthetic data and QueryClient/hook contracts.
- Four civil-calendar cases passed separately in UTC, Asia/Bangkok and America/New_York: leap years, year boundaries and DST-safe date stepping. This does not test production inventory writes.
- Two scanner regression tests passed, including mapped-route expansion and exclusion of test files. Browser/Edge quote/inventory parity remains covered; recommendation parity was added.
- Full local TypeScript and standard isolated Vite build passed. Prerender was explicitly skipped; this is not production SEO/prerender acceptance.
- Local lint has zero errors; existing accessibility/typing/dependency warnings remain. Design audit has zero new structural findings. Generated route/primitive registers are fresh; checks were not weakened.
- Offline standard built-app smoke passed 22 viewport/route cases (11 routes × 390/1440px), with visible headings, no uncaught JS errors and no horizontal overflow. Synthetic empty reads only; this local build predates the final two Kids/Wedding entry rewires, which have separate actual-page tests.
- The unified property-search fixture reproduced a 180-second timeout in its sequential matrix without a failed-assertion artifact. The runner now executes at most two isolated contexts concurrently, retaining all eight RU/EN × 375/390/430/1280 cases, all 34 asserts, 75 Playwright expectations and 12 screenshot call sites. AST comparison proves their expressions/arguments and the per-case body are identical apart from mechanical extraction, result return and guaranteed context cleanup. All eight cases passed locally under the unchanged 180-second cap, with zero external requests/runtime errors. Two matrix contract tests prove complete once-only coverage, ordering, the concurrency bound and propagated failures; the browser entry runs this contract before the matrix.
- Exact-final-head CI is reported separately with its revision and outcomes. Legacy skipped e2e is never counted as passed. Earlier green revisions do not certify the final tree.
- No real bookings, inquiries, support messages, camera/OCR calls, OS installations, Google requests, production financial writes or authenticated production acceptance were performed. Source review and synthetic tests do not establish backend availability or production readiness.

## Quality rubric

Expert source-quality assessment; percent is score divided by fifty, not a measured fraction of correct code. Catalogue completeness is excluded.

| Dimension (ten points each) | Before | Final |
| --- | ---: | ---: |
| Duplication and reuse | 6 | 8 |
| Canonical routing/context | 8 | 9 |
| Architectural boundaries | 8 | 8 |
| Typing/maintainability | 6 | 6 |
| Verification/change safety | 9 | 9 |
| **Total** | **37/50 (74%)** | **40/50 (80%)** |

The improvement reflects removal of twenty exact groups, a reviewed retention ledger and context-preserving routes. It does not erase 466 frontend `any` casts, thirteen >1,000-line source files (including configurations/dictionaries), or the need for dedicated lifecycle/access acceptance of retained operational code.
