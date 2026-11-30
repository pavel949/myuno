# Connected platform-admin workspaces

Source baseline: `872d4ef9f704dc8a3c7c9c5ec192de299f772112`.
Branch: `codex/admin-live-dashboard`.

## Implemented source behavior

The existing Today dashboard and shared token-driven shell are retained. Its attention list
reads existing support, manual-payment-review and open-dispute queues. Each
source contributes at most five records; this is a preview, not a total task
count. Support assignment filters execute before the limit. Support SLA and payment-request deadlines are distinct. Missing assignee names do not imply unassigned.
Independent source failures are disclosed, and missing data never becomes zero.

Exact-record handoffs use existing domain screens:

| Record | Destination |
| --- | --- |
| Support ticket | `/admin/tickets/:ticketId` |
| Manual payment request | `/admin/operations?tab=manual-payments&request_id=:id` |
| Commercial order | `/admin/operations?tab=bookings&order_id=:id` |
| Dispute | `/admin/disputes?dispute_id=:id` |

Order and payment detail reads do not depend on the current list page. They
preserve queue filters on dismissal and distinguish read errors, inaccessible
records and malformed links. Reading a record never submits a decision. Actor
changes unmount order/payment workspaces; their private detail caches are actor
bound. Support detail/conversation and dispute reads are actor bound as well.

Command search uses the actual navigation model and existing creation URLs.
An active administrator defaults to Today unless an explicit permitted workspace
was saved. Prospect actions open the existing `VendorProspectDetail` workflow.
Taxonomy Add now submits through the existing definitions mutation, preserves
input after failure and opens the existing values editor after success.

Marketing tabs preserve their parent workspace, URL/history and return context.
Landing and user handoff IDs persist in the URL. Legacy landing configuration
continues to use its existing registry; this change does not migrate that source
to the newer landing builder. An absent campaign-rules destination is no longer
presented as an interactive state card.

Marketing event diagnostics use exact counts, explicit periods and landing
selection. Event payloads and unverified booking totals do not establish revenue,
unique users or financial ratios. Channel reporting reuses `AcquisitionMetrics`
and recorded `mcc_channel_metrics`; finance links retain the existing finance
workspace. CSV exports the loaded event evidence through the shared formula-safe csvCell encoder. The AI quality report is named
for the records it actually reads, exposes read failures and offers browser print
and the real catalogue destination instead of inert PDF/analysis buttons.

## Verification and release limits

All UI tests use synthetic fixtures; no production business records were created
or changed for QA. No migration, edge deployment, RLS policy, financial writer or
inventory writer is part of this patch. Existing domain mutations remain the
authority and have not been exercised against production.

The initial broad admin run had 311 passing tests and 15 timeouts while a full
compiler process competed for the executor. All affected files were subsequently
rerun without that compiler load. Focused tests additionally cover exact-record
handoffs, actor admission, source failures, taxonomy submission and marketing URL
navigation. Final command outcomes are recorded with the change review.

Design-system audit: zero new or structural findings (pre-existing baseline
findings remain). Changed TypeScript/TSX lint: no errors; warnings remain in
existing code and test fixtures.

`node scripts/qa/admin-case-layout.mjs` passed 24 browser scenarios for the actual
case-list and AI-report components in RU/EN/TH at 375, 390, 430 and 1440 pixels.
External requests were blocked. Checks cover overflow, 44px controls, expansion,
assignment filtering, refresh, failures, empty/partial data, print and catalogue
navigation. Synthetic fixtures are test infrastructure, never operational data.

The last focused verification passed 21 tests across support detail/actor reads,
canonical prospect stages, marketing detail navigation and AI record semantics.
A subsequent catalogue run passed 8 tests across unified records, workspace
navigation and existing domain links. Earlier exact-record, command palette,
taxonomy, home, dashboard and order regression suites also passed. App TypeScript
and changed-file ESLint passed before the final production build. Build and CI
outcomes must be checked on the reviewed source SHA; no deployment is implied.

Additional repairs preserve the existing unified catalogue workbench/provider
selection while replacing legacy self-looping cards with canonical domain-editor
links. Prospect filters use the existing CRM stage definitions (including won),
and unknown legacy stages stay unknown. Changing support records resets local
resolution drafts. Manual landing/user navigation persists valid context in URL
history. AI acknowledgement share is labelled as a recorded admin decision ratio,
not model accuracy; analysis rows are not claimed to be unique listings.

Production publication is not certified by source tests. No live financial or
inventory transaction was performed. A visual rollback uses a forward UI patch. Preserve actor-bound cache keys,
admin admission, safe failure masking and truthful metric labels while restoring
prior presentation. Regenerate source inventories for the resulting source;
no production-record rollback is needed.
An unrelated working-copy change to supabase/functions/mcp/index.ts is excluded.

Earlier local production build: npm run build exited 0 (7,237 modules; Vite and PWA generation complete). Prebuild design audit: zero new/structural findings. Shared CSV safety tests: 2 passed. This identifies a local source check, not a production deployment. CI on the PR head remains a separate gate.

The complete dashboard integration also checks real pointer hits. The nested
decision card sizes to its content; cases and decision summaries share their
area, and work queues occupy their own row. This prevents the queue links from
being covered by adjacent status/revenue panels. Local Edge verification passed
18/18 combinations (RU/EN/TH at 320, 375, 768, 1280, 1920 and 2560px), checking
vertical containment and ordinary provider-queue link clicks without force.
The existing 60-case browser matrix now asserts containment of decision/queue
children as a permanent regression check.

Both dashboard fixture bundles replace case reads with synthetic QueryClient
responses and continue to reject production transports. Home smoke expectations
use /admin for an administrator's default while retaining explicit saved /mc,
invalid-preference and actor/role-change checks. No browser time budget was
increased and no gate was skipped to accommodate the layout defect.

Final local production build after the queue-layout correction: npm run build exited 0; 7,237 modules; Vite build 4m13s and PWA generation complete. Font, service-tag and design prebuild checks passed (zero new/structural design findings). The final committed head still requires the full CI release gates.


Merge validation base: af134ed46117c3dc6899ba37d36e636cb9417217. Creation uses its shared TaxonomyCreateDialog; no parallel inline creator is retained. Six focused merged-source suites passed 119 tests, including navigation, command destinations, Today, shared creator behavior and host integration. Full npm run typecheck passed on the merged source. Final committed-head CI remains a release gate.


Merged-source production build completed successfully: 7,242 modules, Vite 8m36s, PWA generated (79 precache entries). The merged build uses isolated configuration and is not a deploy artifact. Edge pointer/vertical-containment verification on this build passed all 18 language/viewport combinations. Full committed-head CI is still required before release.


### Integration verification against main ba60b58

Navigation is merged with the current public Life OS routes and labels. Both source registers were regenerated from those exact merged files, preserving SOURCE_ONLY_NOTTESTED. The classic homepage gallery fixture explicitly stubs only home_v2=false and retains production-client rejection and network denial. Its Russian search-label assertion follows the current canonical copy. The new Life OS structure search uses shared flex sizing instead of a local max-width override.

Validation: 136 targeted navigation, Today and personal-home tests; 36 source-audit tests; route/adoption freshness checks; design audit 3806 findings, zero new or structural, 475 resolved baseline entries. Six local Edge classic-home smoke cases passed for EN/RU/TH at 375 and 1440 px, including native catalogue clicks and no runtime errors. CI acceptance remains tied to the final PR head; no production deployment or business-record mutation is claimed.


### Follow-up: current public navigation fixtures

CI verify on 834ec90 passed. Connected-source verification also passed types, full unit/PostgreSQL tests, focused timezone checks, production build, lint, compact-home smoke and both admin dashboard matrices (60 isolated-state cases and 18 actual-shell cases). Its remaining layout failure used the retired Trips labels; public browser shards additionally exposed the old header labels/partner count, missing scenario-hook fixture exports and a sticky-search assertion explicitly removed by main's current CSS.

Fixtures now use current Requests labels while retaining the exact /bookings target, Island life with the exact /discover/situations target and all six partner entries including /list-with-us. Scenario reads remain synthetic; scenarioSlug comes from the canonical source. The current home contract checks document-flow search and pinned header geometry rather than reverting main's visual change. Network/client denial, matrix cardinalities, pointer/focus/overflow checks and timeouts are retained. Windows fixture import paths are normalized.

Local validation: 12 Edge cases for Life OS service destinations and current header navigation, plus six fresh-style homepage cases, passed for EN/RU/TH at 375/1440 px with native clicks and no runtime errors. Full final-head CI remains required. No production business records were mutated; production deployment is not claimed by this report.


### Integration verification against main 7832b82

Integrated the admin changes with current main 7832b822770ad9d94e2cb6ea26fe1e77786dabf3. Current upstream MapLibre 6.4.1, public homepage typography and seven rails, task-category integration, updated public fixtures and split fail-closed design/connected workflow gates are retained. Superseded public fixture and Life OS geometry conflicts use the current main implementation. Both design-system inventories were regenerated from the combined source, preserving SOURCE_ONLY_NOTTESTED. The release delta contains 57 UI, read, test and audit files; no backend, migration, generated types, dependency or workflow payload is added.

Fresh locked dependencies were installed. Full TypeScript check passed; 19 focused suites passed all 144 tests, including current MapLibre and attribution-security regressions. Design audit: 3806 findings, zero new, 475 resolved baseline entries; inventory freshness, font and service-tag contracts passed. The existing catalogue mapping diagnostic retains its two unmapped situations warning. Local Edge passed all 24 case-list and AI-quality viewport/language scenarios, including ordinary filters, refresh, errors, printing and catalogue links, with external traffic denied. Production-mode Vite/PWA compilation passed with isolated local-only configuration; its output is test evidence, not the deploy artifact.

Final-head GitHub CI, merge and served-release verification remain separate release gates. These local checks did not mutate production business records or activate backend contracts. Partner approval remains intentionally fail-closed until its canonical decision contract is available.
