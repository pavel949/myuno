# Marketplace unification — audit and wave 1 (2026-12-01)

Evidence, not a norm. The durable rule is in `AGENTS.md`; the approved plan is in `.lovable/plan/`.

## What a guest actually sees

Checked as a signed-out visitor at 1280 and 375 px.

| Route | Result |
|---|---|
| `/experiences`, `/yachts`, `/events`, `/education`, `/flowers`, `/transport`, `/services`, `/classifieds` | open as catalogues |
| `/property/rent`, `/property/buy` (→ `/property/search`), `/property/offplan`, `/property/resale`, `/property/hotels` | open, each on its own layout |
| `/restaurants`, `/beauty`, `/fitness`, `/medical`, `/cleaning`, `/babysitter`, `/pets`, `/pharmacy`, `/delivery`, `/insurance` | redirect to `/discover/services` |
| `/market` | "Маркет пока недоступен" |

## Differences found before the change

| Area | Before |
|---|---|
| Grid | 3 columns (experiences, yachts, flowers, transport) vs 4 (events, education); 1 vs 2 columns on phones |
| Card | bordered via an external CSS class in 3 catalogues, borderless in the rest |
| Category chips, page controls | full-bleed, 12 px off the listing gutters |
| Sort | three different controls (pill select, native select with label, button) |
| Intro | present in yachts and flowers, absent in events and education |
| Result count | shown twice in events |
| Event date | full-width light bar over the photo with a star |
| Broken photo | teal/purple gradient (DESIGN.md forbids background gradients) |
| State in address | events and education lost search, category and sort on Back |
| Education | no search |

## Wave 1 — done

- `MARKETPLACE_CARD_GRID` (2 / 3 / 4 columns) in `src/design-system/ecosystemLayout.ts`, used by every `CatalogCard` catalogue.
- `CatalogCard` owns the bordered surface, padding and title scale; `public-commerce-catalog-card` removed.
- `MiniAppLayout` props: `catalogIntro`, `sortOptions` / `sortValue` / `onSortChange`; chips and `stickySubHeader` sit inside the page frame; the count is not repeated when the header subtitle states it.
- Events: search, category, filters and sort in the URL (`q`, `cat`, `f.*`, `sort`). Education: search and category in the URL.
- Sort moved to the shared control in events, fitness, medical, beauty, yachts.
- Neutral placeholder for a failed card photo.

## Not done yet

| Wave | Scope |
|---|---|
| 2 | `/services`, cleaning, babysitter, pets, transport (pill chips, own cards, own filter button) |
| 3 | property family: visuals, search and filters only; pricing, availability and booking untouched |
| 4 | market, pharmacy, delivery, classifieds, insurance |
| Detail pages | one template: header, gallery, facts, reviews, sticky action |
| Dates | two shared pickers; native `type="date"` in `FlowersOrder`, `ServiceFunctionOrder`, `AirportFastTrackPage`, `InsuranceQuote` |
| Filters | one sheet: `UniversalFilter` vs `MarketplaceFilterSheet`, `HotelFilters`, resale sheet |
| Experiences entry | keeps its own masthead and filter button next to search |
| Top menu | yachts and events highlight "Сервисы" although they are reached from "Впечатления" |

## Wave 3, part 1 — property split into two marketplaces (2026-12-01)

Before: `/property/resale` and `/property/hotels` showed one pill row mixing Nightly, Monthly, Long-term, Buy, New projects, Resale and Hotels; `/property/hotels` highlighted "Аренда" in the top menu; the rent search on `/property/rent` had unframed fields.

Done:
- `propertyMarket()` in `src/lib/real-estate/propertyMarkets.ts` decides Rent or Buy for the top menu and the section menu.
- `PropertyHubTabs`: Rent | Buy switch plus only the current marketplace's sections, as square chips like other catalogues. "All homes" left the menu; the mixed catalogue stays reachable at `/property/search?mode=all`.
- Rent search on `/property/rent`: one framed card, boxed fields, Where / When / Who in the first row.

Still open in the property wave:
- `/property/search?mode=buy` keeps its own All / Rent / Buy switch and two market cards instead of the shared section menu.
- `/property/offplan` landing shows no section menu.
- Listing cards (`PropertyListingCard`, `ResalePropertyCard`, `OffplanProjectCard`, `HotelPropertyCard`) are not yet on the shared card scale.
- Filters: resale sheet and `HotelFilters` versus the shared filter sheet.
- Rental complexes on `/property/rent` have no photos (icon placeholder).
