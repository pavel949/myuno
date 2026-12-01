# #347 first containment tranche: catalogue intake and legacy replay

Baseline: d151a23cf0526d6ae9183f2a7cc2f34ec8e6f25d. On 25 November, SELECT-only inspection of the live Lovable database confirmed that the CHECK constraint on consultation_requests admits vacation_rental, property_consultation, property_tour, full_management, investment_advice and the dedicated tours/tour_booking exception. The new catalogue form supplied property_rental_search and property_purchase_search, neither admitted. The general RPC creates a fresh UUID and has no request-key handling; the separate submit_experience_inquiry RPC has its own receipt/key mechanism.

## Implementation
Use the existing consultation path and actual catalogue query parser, allowlist metadata, preserve valid criteria/THB bands, never label long-stay requests as nightly rental, and expose the acknowledged UUID. No new request table or booking/payment state. Generic search intake is residential only; the dedicated experience form retains its separately verified explicit replay opt-in. All default clients now refuse replay of an uncertain general RPC, including after a remount; only the actual receipt-backed experience adapter and isolated candidate tests opt in. This is containment, not a server-side duplicate guarantee. On definite validation rejection, correction remains available. Search receipt does not certify delivery; the operator can use the ID. Invalidation covers existing consultations, Inbox and the signed-in user's requests.

## Validation / rollout
Added/revised isolated Vitest regressions for admitted types, search criteria/clear precedence, price basis, unknown keys, uncertain retries and confirmed replays. No production SQL/Edge/role/business writes. Exact-head CI and isolated browser tests are required before merge. Direct repository clone is unavailable in this runtime (DNS); no new locally run Vitest or full build is claimed. Existing review-only general consultation writer (docs/hardening/consultation-intake) and #310 need compatibility review with the current experience-specific writer; do not activate either as a side effect of this PR. Full server allowlist, idempotency, notification delivery, finance, roles and other connected gates remain in #347. Rollback: revert the frontend/test changes only; do not re-enable unsafe general replay without a verified server contract.


## Integrated review, 2026-11-27
Source from PR #348 (head 7ba45349407b3096daf9daa807537141c25223bc) is integrated into a readiness branch based on main b8aed6df. The later rental fixture denial boundary is replaced by one synthetic receipt writer, retaining the explicit ban on bundling live backend modules. Review also repaired loss of the homepage maxPrice sale cap: the enquiry intersects it with the same price band as catalogue results. Conflicting numeric bounds are withheld rather than inventing a valid budget; original allowlisted search criteria remain available to the team. Catalogues and canonical URLs are preserved. No SQL, Edge, credentials or production mutations are included.

### Verification before main refresh
- 98 focused tests passed across ten files, including the actual enquiry form and existing Inbox/consultation handoffs.
- Rental UI: 24 isolated browser cases passed (15 language/viewport combinations, six theme/contrast cases, loading/empty/error states); synthetic receipt writer only, no external requests.
- TypeScript, changed-file ESLint, design audit (zero new/structural), generated register and diff checks passed.
- Snapshot-only commit 185fefe6d passed all six active CI workflows; legacy e2e was skipped. Its verify job includes ten importer tests; the six locally blocked CLI tests passed there.
- Final combined-head CI remains required. No hosted business transactions, database restore, schema/Edge activation or actual notification delivery were tested.


## CI correction and focused evidence — 2026-11-29
The full 5f905304 suite had 6210 passing and two failing cases in OffplanEnquiry.actual.test.tsx: both assumed the generic unverified writer could be replayed. They now assert preservation of unit context and input, one RPC after a lost response including after remount, no unacknowledged reference or notification, and correction after a proven validation rejection. Existing exact-unit and documents receipt paths remain covered. AGENTS wording now matches PROJECT's opt-in recovery contract. The security workflow retains source-bound JSON for all 61 focused cases, with no failed, skipped or todo cases admitted. This remains synthetic client acceptance, not activated server idempotency or delivery.


### Final recovery UX verification — 2026-12-01
The universal shared form now uses the central reconciliation classifier and localized error copy, retains inputs, disables replay after uncertain writes, and offers the existing contact page in a new tab. Definite validation failures still permit correction; capital behavior is preserved. All 72 cases in the five focused suites passed locally, including actual off-plan and shared forms. Final current-main CI remains required.


### Owner intent continuity
Reconciliation UI is bound to the attempted actor and entity/intent context. A pending URL change cannot rewrite the attempted request; the same uncertain goal stays blocked. A deliberate different owner goal retains contacts and uses its existing intake scope. Definitive rejection permits correction. The shared helper remains client replay authority.
