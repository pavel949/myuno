# Source duplication and canonical-route cleanup — 2026-12-05

Baseline: main `44885a83f8e85b1f02a6723950d53867d4023adc`, tree `ec4a2ce7105fc79bd3b039506682c5a00dee9095`.
Scope: application source and Supabase Edge source; excludes test folders and test/spec files. No live records, schema, privileges, payment flows or Edge deployments changed.

## Reproduce

```
node scripts/qa/duplicate-source-audit.mjs
node scripts/qa/duplicate-source-audit.mjs --frontend-only
node --test scripts/qa/duplicate-source-audit.test.mjs
```

The TypeScript scanner groups function bodies of at least 70 tokens after removing comments/whitespace. Exact groups retain identifiers and literal values. Identifier-normalized matches are investigation candidates, not evidence that business behavior can be merged. Whole-file hashes include CSS. These commands do not establish dead-code safety, security equivalence or runtime correctness and are not an enforced CI duplication budget.

| Measure | Baseline | After cleanup |
| --- | ---: | ---: |
| Application + Edge TS/TSX source files | 2,816 | 2,819 |
| Exact repeated body groups, application + Edge | 36 | 33 |
| Identifier-normalized candidate groups, application + Edge | 54 | 51 |
| Exact repeated body groups, frontend | 31 | 28 |
| Identifier-normalized candidate groups, frontend | 49 | 46 |
| Explicit `as any` / equivalent casts, application + Edge | 515 | 515 |
| Explicit casts, frontend | 466 | 466 |
| Identical browser/Edge file pairs | 3 | 3 |

Final branch also includes non-overlapping main updates through `754ef91262820c4d5789fc6fcc227c4001ffb545`, including one new source configuration file. The cleanup itself adds two shared production modules. Tests and audit tooling intentionally add code. This is a reduction in repeated implementation, not a claim that the entire repository shrank or that loading got faster.

## Implemented

- Six landing pages share choice-card and statistics rendering. Each page retains its content, choices, SEO and destination URLs.
- Four marketplace surfaces share the same category-icon lookup. Unknown and prototype-property names now reliably return the fallback icon instead of an unrenderable inherited object/function.
- Three content-creation groups share their menu-item renderer; provider identity, content type and action query remain unchanged.
- These nineteen repeated implementations become four shared implementations, removing fifteen copies.
- `/mc/quick-expense` becomes a replacement alias for `/mc/expenses/quick`; `/property/commercial/browse` and `/property/land/browse` similarly use their established base catalogues. No old URL is removed. The shared redirect retains repeated query parameters, hash and router state. Parent routes/guards remain intact. These are client router redirects, not claims of HTTP 301/308 responses.
- Added parity coverage for the intentionally mirrored browser/Edge related-property contract.

## Route review

The register contains 719 route declarations and four identical-path groups. `/property`, `/developer-portal`, `/mc` and `/capital` are legitimate parent layouts and child index routes. Removing either would break layout or access scope. The apparent `/discover/:goal` collision expands into four concrete goal paths; the generic `:code` fallback remains separate. The scanner expands mapped variants before reporting candidates.

The same component under different URLs is not automatically a duplicate: investment operation tabs, cluster-specific surfaces, persona entry points, create/edit steps and property-scoped inventory retain distinct context. Three proven equivalent entry aliases were consolidated as above. No claim is made that every legacy alias has been semantically certified.

## Preserved intentionally / next priorities

- Browser/Edge mirrors: hotel quote, property inventory and related-property ranking. Different packaging contexts make deletion unsafe; parity tests protect their contracts.
- Cart callbacks remain separate pending explicit review of currency assumptions and offer context. This cleanup does not change prices or monetary authority.
- Thirteen frontend files exceed 1,000 lines, including configuration and dictionaries; line count alone does not justify splitting them. Prioritize large behavioral components such as listing wizard and contact detail using contract tests.
- Improve typing at domain boundaries before mechanically removing 466 frontend `any` casts. They are debt, not proof of 466 bugs.
- The remaining 33 exact-body groups and 51 similarity groups are a review queue, not thirty-three independently verified defects.

## Quality assessment

Expert rubric, five dimensions worth ten points each. Percent means score divided by fifty, not a measured percentage of correct code or production readiness. Catalogue completeness is excluded.

| Dimension | Before | After |
| --- | ---: | ---: |
| Duplication and reuse | 6 | 7 |
| Canonical routing and context preservation | 8 | 9 |
| Architectural boundaries | 8 | 8 |
| Typing and maintainability | 6 | 6 |
| Verification and change safety | 9 | 9 |
| **Total** | **37/50 (74%)** | **39/50 (78%)** |

## Verification

- 227 tests passed across ten files on the combined tree, including 70 focused regressions across seven files: actual landing components in RU/EN, provider-bound creation, category fallback, actual MC/property route groups, shared redirect contracts and browser/Edge recommendation parity.
- Offline built-app Chromium smoke passed on all six changed landing routes at 390px and 1440px (12 cases): visible headings, no uncaught page exceptions and no horizontal overflow. Synthetic empty reads only; this build predates the non-overlapping service-discovery synchronization.
- Two scanner regression tests passed, including test-file exclusion and mapped-route collision handling.
- Full TypeScript check passed. Standard isolated Vite build passed (prerender explicitly skipped); changed tracked TypeScript lint reported zero errors and three existing warnings. Exact-commit CI results must be reported with the reviewed revision; a focused green run is not an aggregate or production certificate.
- Isolated route tests replace page bodies and transition chrome, retaining the actual route groups. They prove alias routing/context behavior, not authenticated production permissions or persisted transactions.
- No real inquiry/order was submitted. No production release performed for this cleanup.

## Second cleanup pass

After the first batch passed all six active workflows on `64d7898d6638605aadcfcfe75956d80064391439` (legacy e2e skipped), a second bounded pass:

- Shares the unchanged sale/rent toggle between land and commercial catalogues. Each page still owns URL updates, query admission, filters and data loading.
- Shares the knowledge-row localization projection between the hub, section and article hooks. Exact query keys, city/published/section/slug predicates, enablement, cache profile and error behavior remain unchanged. Only the article continues to expose `updatedAt`.
- Adds actual catalogue-page RU/EN switching checks with repeated unrelated query parameters, plus actual QueryClient/hook tests for localization, fallback, errors, empty results and missing city. No production reads or submissions.

The same scanner now reports 31 exact groups and 49 identifier-normalized candidate groups across 2,820 source files; three runtime mirror pairs remain intentional. This is five fewer exact groups than the original baseline (36), not proof that all remaining groups should be merged. The rubric stays 39/50: this modest cleanup does not remove the larger typing and architectural debt.

Local focused run: 40 tests in three files passed. Final TypeScript, design guard, register freshness and exact-head CI results are reported with the branch revision rather than inferred from the previous green commit.

## Third cleanup pass

- Footer and download button now share only their delayed install-prompt wait. Their immediate-prompt cancellation and `/install` fallback policies remain separate. The existing three-second deadline remains, including an unresolved prompt; a settled operation removes its event listener/timer. Rejected install promises resolve to an unsuccessful attempt rather than leaking an unhandled rejection.
- Expense vendor suggestions share one item renderer across recent/frequent groups. Selection, counts, language, current value, category suggestion and group admission stay unchanged. Removed three unused imports/bindings; the private data hook and authorization/query behavior are untouched.
- Fifteen targeted tests pass, including actual footer/download entry components and the actual vendor picker with synthetic autocomplete data. The picker test supplies JSDOM's missing `scrollIntoView` API locally without replacing Command/Popover behavior. These tests do not prove native OS installation or production financial writes.

The same scan now reports 29 exact groups and 47 identifier-normalized candidates across 2,821 source files. No new production data or routes were introduced. The assessment remains 39/50; repetitive source removal alone is not a production-readiness certificate.

## Fourth cleanup pass

- Map click and marker drag now reuse one handler within each of the project and transport pickers. The pickers remain separate: their address fallback, confirmation, city and project rules differ.
- Investigation exposed a render-loop defect in the project picker: `useGoogleGeocode` returns a fresh wrapper object each render, while the search effect depended on that object and set a new empty results array. Both pickers now depend on the hook's stable callback functions instead of its wrapper object. Request payloads and locale/country arguments remain unchanged.
- Regression coverage includes actual picker components with synthetic map events, explicit confirmation, missing coordinates and project coordinate fallback. A separate test uses the real geocode hook and a stubbed Google SDK to render, search, select and confirm without an effect loop or outbound traffic. No Google credits, production data or real location services were used.

The unchanged scanner now reports 27 exact groups and 45 identifier-normalized candidates: nine fewer exact groups than the original 36. Remaining similarity still requires domain review; it is not permission to merge unrelated commercial workflows.
