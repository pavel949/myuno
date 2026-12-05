# PROJECT.md — myUNO
## Canonical Product & Engineering Constitution

> **v3.3.0 · 27 Nov 2026 · production core: `myuno` (app package 3.55.5)**
> Deployed identity is the commit/build emitted by `scripts/build-identity.mjs` in `/version.json`, not this header.
> Canonical context for Codex, Lovable, other AI agents, engineers, product and operations.

## 00. How to use this document
Read before product, architecture, DB, auth, workflow, commercial or UX changes. Identify: real problem; canonical domain; actor/scope; place in the Operating Loop; whether the change extends truth or creates parallel truth; evidence required.

If this document conflicts with current code/live DB, do not force it onto production. Verify current source + read-only evidence and govern the correction under §20. Distinguish **VERIFIED CURRENT**, **APPROVED TARGET**, **REFERENCE IMPLEMENTATION**, **RECOMMENDATION**. Never call target state implemented.

## 01. What myUNO is
myUNO is a **destination property, services and living operating system**.

`Discover → Decide → Quote/Price → Request/Reserve/Transact → Pay where applicable → Stay/Receive Service → Operate/Support → Account → Retain → Repeat/Refer/Own/Invest`.

It connects trusted property/service supply, local execution, distribution, customer relationships and financial truth for customers, operators, providers, owners, agents and management.

**Living is an experience/surface category over canonical domains, not a separate domain model.**

## 02. What myUNO is not
Not another OTA, classifieds site, generic marketplace, “contact us” services directory, mini-app collection, duplicate PMS/CRM/accounting stack, separate Layantara app, or AI demo inventing data. `myUNO-final` is an independently maintained Next.js application; this repository is the React/Vite myUNO App. Both must represent the same verified Layantara catalogue and tariffs. See [application identity and parity](docs/LAYANTARA_APPLICATION_PARITY.md). Older donor-only wording is superseded by the owner's 2026-10-21 decision. Catalogue parity never makes both applications concurrent booking writers for the same nights. A repository name, route or database label never establishes which commit, data project or domain is deployed; always state repository, data project, SHA and publication status. **One Operational Reality** is the product.

## 03. Current strategic objective
Production operational convergence:
`Ignatev Estate → Layantara | Condominiums`.

Immediate proof: run a real Layantara booking from quote through checkout and P&L using canonical systems, isolate Layantara/Condo teams, preserve founder consolidated oversight, and keep the architecture reusable.

Until checkout acceptance passes, first revenue uses **assisted booking/enquiry**: provisional Bangkok civil-date quotes from configured tariffs, CRM-captured enquiry with search context, and human confirmation. It never claims a reservation, charge or instant confirmation.

Priority: `correctness → security → operational completeness → usability → distribution → scale`.

**Services architecture is canonical now; full Marketplace activation remains P1 and must not expand the current property P0.**

## 04. Canonical Operating Loop
Shared: `Discover → Select → Quote/Price → Request/Reserve/Transact → Pay → Fulfil → Support/Operate → Account → CRM → Repeat`.

**Generic “order/request/booking” in diagrams does not imply a DB table.** Specific entities are `orders`, `service_orders`, `property_bookings`, etc.

Property rental: `Property → Availability → Rate → Quote → checked/atomic commercial + inventory commitment → Verified Payment where required → Confirmation → Stay → Checkout → Reconciliation → P&L`.

Do not infer a fixed ordering between creation/mutation of `orders` and `property_bookings` from this diagram. Follow the verified canonical writer contract. Commercial transaction ≠ inventory commitment; successful `orders` state does not prove successful inventory reservation; payment confirmation ≠ booking confirmation.

Property purchase: `Project/Unit → Terms → Enquiry → Qualification → Viewing/DD → Transaction → Ownership/PM`. Never force Buy into rental semantics. The physical UUID is properties.id across off-plan, resale, rental and management; project_units.property_id is the existing sales bridge, not a new physical identity. Newbuild buyer enquiries use structured project/unit/physical-property/offer/intent context in the existing consultation intake; a reservation request commits neither inventory nor payment. Source refreshes stage provenance and explicit units, preserve last-known-good on failure and never infer sold from missing rows. See [first-release contract](docs/newbuilds/2026-10-25-first-release.md) for implementation and activation boundaries.

Services: `Discovery → Provider/Offering → Availability/Slot where applicable → Price → Service Request/Booking → Fulfilment → Payment/Settlement where applicable → CRM`.

Service modes:
- **REQUEST**: provider/human confirmation required.
- **BOOK**: offering/availability known; payment may be later/outside myUNO.
- **BOOK+PAY**: offering, availability and server-authoritative price known; canonical checkout exists.

Each service vertical must define its authoritative capacity/hold point independently of payment. **Payment must never substitute for capacity reservation.**

Creating `service_orders` does not automatically create/require `orders`. If a vertical needs platform checkout/settlement/ledger, use an explicit idempotent reconciled bridge. Where bridged, persist deterministic linkage and enforce at-most-one active commercial order per service transaction unless an explicitly modelled retry/version contract requires otherwise. Never create two financial truths.

**Structured request → Marketplace first. Exceptional request → Concierge.** Concierge never creates a second service-order model; if it finds a structured offering, hand back to the canonical Marketplace workflow.

## 05. One Operational Reality
`Project ≠ Property`; `Property ≠ Operating Space`; `orders ≠ property_bookings`; `service_orders ≠ orders`; `Payment ≠ Ledger`; `Person ≠ Role`; `Provider ≠ Organization`; `UI state ≠ Domain state`; `CRM event ≠ Domain authority`.

Homes, Services, Concierge, PMS, Agent, Owner, Finance and CRM are projections: **different views, one state**.

**Immutable/auditable snapshots such as accepted quotes may preserve historical commercial state. They are evidence of the agreed state at a point in time, not competing canonical truth.**

## 06. Canonical domains / sources of truth
Before adding a table/enum/hook/context/workflow, find the existing canonical implementation and prove it cannot represent the requirement.

- Physical asset: `properties`.
- Project: project domain; never auth scope by itself.
- Rental inventory: `property_bookings` + canonical blocks/exclusion.
- Stay dates: `[check_in, check_out)`.
- Commercial order: `orders` where the canonical commercial-order contract applies. Property bookings and service requests remain separate domain entities.
- Payment: verified canonical payment writers; `payment_intents` where provider/Stripe state applies.
- Accounting: `ledger_entries`.
- Services catalogue: approved services/providers + safe public projections.
- Service request/booking: existing `service_orders`.
- Service availability: server-side busy-slot/availability rules where applicable.
- Relationship: unified CRM/person.
- Operational scope: Management Company + Operating Space + property assignment.
- AuthN: Supabase Auth. AuthZ: RLS + RBAC/module/action/property/Space.
- Public discovery: allowlisted projections; private operations: authorized canonical records.

`providers.id ≠ orgs.id`; `orders.provider_org_id` references an org/counterparty. Missing trusted provider→org mapping blocks flows requiring commercial settlement, but need not block request-only `service_orders`.

## 07. Actors & Operating Spaces
One person may be guest, renter, buyer, investor, owner, referrer, agent, supplier and/or employee; these are relationships/personas, not duplicate identities. Generic `uno_team` means employment, not global private authority.

`Management Company → Operating Space → Properties + Members`. Target: `Ignatev Estate → Layantara | Condominiums`.

One primary Space/property unless approved otherwise; cross-space membership explicit; empty/invalid scope never means All. **Operating Space = WHERE; RBAC/module/action = WHAT.** Space membership alone never grants Finance/Pricing/Booking/Admin capability.

**Operating Space constrains employee/management operational access; it does not replace independently verified customer, owner, provider or public rights.**

## 08. Product Surfaces
**Homes:** `Rent | Buy`; Search → Results → Project Portal → Category/Units → Unit → Terms/Availability → Quote → Booking/Enquiry.

**Services Marketplace:** `Services → Category → Provider/Offering → Availability → Price → REQUEST|BOOK|BOOK+PAY → Confirmation → My Services`. Existing/partial verticals include transport, vehicles, tours, yachts, flowers, beauty/spa, cleaning, fitness, restaurants/events. Code/route existence ≠ readiness. Verify real providers, approved offerings, safe fields, price, availability, commerce mode, mapping, fulfilment, settlement where applicable, and admin editing. No fake fallback catalogue.

Experience editorial discovery (`attributes.discovery_only`) may publish verified concierge-mediated information before commercial onboarding. It displays source-backed photography/descriptions and direct concierge-mediated information, without inherited tariff variants, myUNO booking/payment forms or claims of partnership, price, availability or commission. Public approval is editorial publication, not provider verification or commercial readiness.

**Concierge:** human escalation/orchestration only when structured Marketplace cannot safely fulfil. Concierge may maintain a case/orchestration record for conversation, requirements, coordination and resolution, but that record must not become a competing booking, payment, inventory or service-order authority. When a structured service is selected, return the transaction to the canonical Marketplace/service workflow.

**PMS:** Today, Calendar, Bookings, Properties, Workspace, Stay Detail, Housekeeping, Maintenance, Rates, Inventory, Finance, Owners, Staff.

**Agent:** authorized inventory/search/availability/pricing/markup/quote/request/booking/status. Availability is instant/request/partner-confirmed.

**Owner:** authorized properties/bookings/occupancy/finance/statements/payouts/maintenance/docs.

**CRM:** context/history across property + service journeys; never transactional truth.

**My:** prefer Stays / Services / Requests / Properties / Payments-Documents. Do not expose ambiguous generic “Orders” mixing internal domains.

## 09. Reference implementation — Layantara
First full property-operating acceptance: `Resort → Categories → Villas → Rates → Availability → Booking → Guest Ops → Housekeeping/Maintenance → Finance/P&L`.

No separate booking engine, calendar, guest DB, ledger or CRM. Differences from condos belong in configuration/scope/category/commercial policy.

**Never seed/infer the 39-villa/category manifest from this document. Verify source data.**

## 10. Business model
Engines: rental/management; sales/investment; owner/asset management; agent distribution; Services Marketplace GMV/fees; monetized high-touch Concierge; separately governed investment/trust products.

Property flywheel is economics, not a required state machine. Services are revenue plus high-frequency trust/retention. Every monetized flow defines payer, revenue event, fee, counterparty, recognition and accounting destination. Never invent a universal Marketplace commission.

**A service request is not GMV. Marketplace GMV/revenue is recognized only from the configured, verified commercial/financial event for that vertical.**

## 11. Architectural invariants
1. One Operational Reality.
2. `myuno` is production core.
3. Project grouping grants no operational access.
4. Operating Space is scope, not property/finance truth.
5. Space=WHERE; RBAC=WHAT.
6. DB authority protects rental inventory.
7. Successful order ≠ successful inventory reservation.
8. Order/Booking/Payment/Ledger remain distinct.
9. Payment confirmation ≠ Booking confirmation.
10. `service_orders` ≠ `orders` until explicit reconciled bridge.
11. Public uses safe projections; private uses authorized records.
12. Privileged service-role handlers authorize first.
13. Client IDs/totals/payment states/recipients are untrusted.
14. Auth fails closed; cache cannot broaden auth.
15. Persona change does not duplicate identity.
16. CRM is not transactional truth.
17. Financial changes are reconcilable/idempotent where required.
18. Production migrations are forward + rollback-aware.
19. Do not merge working specialized workflows without proven equivalence.
20. Search existing canonical implementation before creating new domain structures.

## 12. Financial & Booking invariants
`[check_in, check_out)`: 10→13 occupies 10,11,12; 13 may host next arrival. Avoid timezone-sensitive date-only parsing. DB overlap/inventory constraints are final authority.

UI `paid` is not payment truth. Manual/off-platform payment requires authorized actor, trusted order/amount context, canonical reconciliation and accounting consequence. Stripe/webhooks require verified evidence/idempotency.

`ledger_entries` is accounting truth. Operating Space filters/reports finance; never a second ledger. Shared/unallocated costs stay explicit.

**Operational forecasts, pending amounts and provisional accruals may exist, but must be explicitly labelled non-posted/provisional and must not be included in realized P&L as though they were posted ledger truth.**

## 13. UX Principles
Trusted infrastructure, not noisy marketplace. Task first. One obvious primary action. Next **safe** action, not every action. Exceptions before dashboards. Progressive disclosure. Information density may be high; control density low. Mobile-first 375px. RU/EN resilient. Status not color-only. Loading/empty/error distinct. Failed data never zero/all-clear. No page-level overflow. Project Card ≠ Unit Card. Respect public/private boundaries. Admin/content tooling is production-grade. UNKNOWN remains unknown.

### Property pricing workspace

`/mc/rates` opens the selected property's price calendar. Two dates select an inclusive range in either order, while date fields support cross-month edits. Calendar cells show the nightly amount before discounts, fees and rate plan adjustments. Base rates, stay discounts, and seasons are accessible through price settings. The property selector uses the existing workspace access list. Calendar saves use the checked, price-only writer and never write occupancy or historical booking totals.

### Short-stay journey

Public search carries dates and guest count into the listing and booking entry. Request-to-book uses the existing enquiry and never claims a reservation or charge. Tracking links to the guest's trip only when an actor-bound read resolves the exact inventory record for a confirmed order. Today surfaces incoming enquiries and opens the exact existing inventory booking from arrivals, departures or current stays. The price editor hands off to the same property and Bangkok civil date for availability and booking details.

## 14. Engineering Rules
Small reviewable tranches. Never combine auth cutover, schema redesign, money changes and broad UX redesign.

`Audit → Design → Isolated Tests → Implement → Verify → GO/NO-GO → Next`.

Never edit applied migrations; use forward migrations + security-preserving rollback. Test RLS as authenticated non-owner. UI filtering is not isolation. No production business writes for QA. Admin bulk mutations confirm every selected row before full success; listing activity never establishes sale status. Public inquiry and detail use the same stored tariff eligibility and cancellation description. Commercial forms preserve each stored amount column, billing unit, rental/sale currency and explicit offer mode; amounts never infer offer intent or convert between tariffs. Home rental discovery is a compact photo/title/area carousel linking to the canonical rental marketplace with selected-home context; detailed facts, prices and conditions belong in the marketplace and detail. Marketplace cards/detail/inquiry expose coexisting recorded rental periods together through one tariff selector; conflicting same-period sources require confirmation and disable automatic quotes. Owner metadata editing preserves valid zero dimensions. TypeScript strict. Restricted query keys include actor/company/scope/revision or are evicted. Test changed operational UI at 375/390/430 + desktop. Never fabricate successful transitions.

Security rules proven by recent audits:
- Direct CRM/lead/score/referral/activity writes bind actor columns to `auth.uid()`; client-supplied identity is ignored.
- Self-service onboarding (e.g. `register-mc`) creates the company and membership only; operational roles such as `property_manager` require administrator approval.
- Spreadsheet/CSV exports pass through `src/lib/export/csvSafe.ts` to neutralise formula injection.
- Confidential document links are short-lived and signed at read time; long-lived URLs must not outlive membership.
- Edge handlers minimise PII in logs, validate redirect origins for payment URLs and authorise caller/object before any service-role client.
- Seeded test accounts never hold production admin roles with known credentials.

General consultation clients must not replay an uncertain write until the deployed writer has a verified idempotent receipt contract. Retain the pending intent and offer human reconciliation; definite validation rejection permits correction. Dedicated receipt-backed adapters opt in explicitly. Source: [intake containment](docs/qa/CONNECTED_INTAKE_CONTRACT_20261125.md).

## 15. Definition of Done
Build/UI success is insufficient. Done requires canonical-domain correctness, server auth, explicit states, mobile/RU/EN, tests, auditability, no duplicate truth, rollback evidence and safe operational acceptance where relevant.

If intended operators should manage rates/photos/descriptions/inventory/publication/providers/offerings/pricing, requiring developer/DB edits means it is not operationally done.

**P0:** money/order gate GO; verified Layantara/Condo Spaces; teams isolated + founder consolidated view; Properties/Calendar/Today/Bookings use one scope; controlled Layantara booking completes quote→checkout through inventory/payment/operations/CRM/accounting; finance reconciles.

**P1:** Agent Workspace; coherent Homes Rent/Buy; real Services Marketplace + Concierge fallback; Stay 360; Owner/Map/Notifications/Admin.

## 16. Current P0
**Replaceable execution pointer; update after every accepted gate. After a gate is accepted, replace it with the next unresolved gate; do not rerun accepted work without new contrary evidence.**

`A Final Order Mutation Security → B real Space manifest → C seed Spaces with enforcement OFF → D resolver/cache isolation → E Properties → F Calendar → G Today → H Bookings → I supervised enforcement → J Layantara E2E → K Housekeeping/Maintenance → L Identity/CRM → M Finance/P&L`.

Proven money/inventory bypasses block progression; unrelated broad security research does not automatically expand P0.

After P0: Agent Workspace; Homes Rent/Buy; **Services Marketplace Activation** (real provider/vertical audit, remove fake fallbacks, admin editing, pricing, availability, commerce modes, provider→org mapping where required, request/booking, fulfilment, optional commercial bridge/settlement, Concierge fallback); Stay 360; Owner/Map/Notifications/Admin.

**Status note (2026-11-27, evidence, not gate acceptance):** forward security migrations 0035–0043 (public read RPC grants, actor-bound inserts, exact-key guest flag reads, review privacy, slot limits, lead score/referral actor binding), admin consolidation with legacy redirects, Inbox exact-record handoffs, concierge CRM/WhatsApp routing (PR #340) and Design Bible v4 marketplace convergence have landed. Gate A (Final Order Mutation Security) and E3 remain NO-GO until a separate owner decision; the pointer stays at A.

Stop for review after money, inventory, RLS, schema or enforcement changes.

## 17. Explicit Non-Priorities
No parallel PMS/CRM/finance/property/service-commerce models; no new/replacement Channel Manager architecture before PMS stability (**do not break or remove required existing integrations**); no geographic expansion before Phuket loop works; no white-label PM SaaS; no speculative AI without source data; no broad aesthetic redesign; no schema rewrite for naming purity; no public exposure of private operational data; no endless security-audit expansion after finite P0 unless a proven critical blocker exists.

## 18. Evidence / No-Hallucination Rules
Never invent specs, coordinates, availability, prices, payments, providers, roles, permissions, production state or tests. Missing stays missing. **Absence of evidence = UNKNOWN, not false.** Never turn UNKNOWN into a default to make UI complete. Target ≠ implemented. Migration file ≠ applied. Deploy ≠ working path. UI filter ≠ RLS. Green build ≠ business correctness. Synthetic test ≠ production transaction. Prefer current code/live read-only evidence over stale docs. Report conflicts. Use exact paths/migrations/SHAs/test counts for implementation claims.

## 19. Canonical Documentation Map
`PROJECT.md` = constitution. `AGENTS.md` = concise execution invariants. `docs/canonical/MYUNO_CONNECTED_PRODUCT_BLUEPRINT.md` = connected loop/convergence. `docs/canonical/OPERATING_SPACES_DESIGN.md` = Space contract. `docs/convergence/UX_FOUNDATION_AUDIT.md` = UX evidence. `docs/convergence/FINAL_ORDER_MUTATION_SECURITY.md` = order/payment evidence. Operating Spaces E1–E2.x = implementation evidence. `docs/hardening/rollback/` = security-preserving rollbacks.

Canonical docs describe approved architecture. Convergence/audit docs are evidence, **not permanent normative authority**; promote durable accepted rules into canonical docs. Roadmap is execution, not architecture.

## 20. Change Governance
**A Routine:** UI polish/tests/copy/non-semantic refactors/bug fixes preserving invariants → normal PR.

**B Domain:** workflow/status/source ownership/pricing/availability/CRM/Operating Space/Marketplace behavior → design note + tests + canonical-doc update.

**C Critical:** money/refund, inventory reservation, ledger, auth/RLS, production schema cutover, Space enforcement, source-of-truth boundary → `Evidence → Contract → Isolated tests → Forward implementation → Security-preserving rollback → Read-only verification → GO/NO-GO → Controlled activation`.

Passing tests is evidence, **not automatic approval**. Never start the next critical tranche automatically. Critical reports state files/migrations/functions, behavior changed, canonical logic unchanged, tests/counts, production evidence, blockers, rollback, SHA, GO/NO-GO.

**Final rule:** when speed conflicts with canonical integrity, preserve canonical truth. When documentation conflicts with evidence, preserve evidence and update documentation.

### Service navigation situation mapping (2026-11-18)

Disabled product commerce is excluded from service discovery using the same launch admission as product pages, independently of focus mode. While restaurants and delivery are hidden, their legacy links resolve to the unfiltered services hub rather than an empty food category. This is navigation-only: it does not activate commerce, modify catalogue records or remove existing routes.
Public service situation filters consume `catalog_life_map` service identities and active `life_situations` through `useCatalogFromDB`. Existing generated deterministic service UUIDs remain canonical; explicit slug aliases do not create duplicate entities. Admin LifeOS mapping edits invalidate catalogue caches. A successful empty mapping is authoritative; static situation tags are degraded loading/error fallback only. Menu parent placement is edited in Master Catalogue; this is distinct from property/project relations and experience topics.

### Concierge request delivery contract (approved target; activation pending)

Submitted human concierge inquiries retain `help_requests` authority and link an idempotent, explicitly company-scoped CRM task. Administrative WhatsApp copies go to both owner-approved recipients with independent acceptance/uncertainty records; language capabilities do not suppress either copy. Contact links alone never establish saved CRM intake or automatic notification delivery. AI onboarding classification alone is not a submitted human inquiry. See [review candidate and coordinated activation](docs/hardening/concierge-crm-routing/README.md); this target is not evidence of production activation.
