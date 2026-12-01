# System integrity audit — 2026-12-01

Evidence, not a norm. Static source audit plus a guest link crawl of the dev server (384px, RU) and read-only database queries. Not verified: notification delivery, staff role visibility, applied grants, focus-mode flag state (no `feature_flag:focus_mode` row was found).

## Scores (0–10)

| Area | Score | Main reasons |
|---|---|---|
| Architecture | 5 | Six navigation/discovery registries; two mounted life-situation pages (`/discover/:code`, `/life/:code`); 721 `<Route>` declarations in four files, 69+ redirect-only; static taxonomy served as DB fallback |
| Visual | 6 | 15 catalogues share `MiniAppLayout`, 12 share `CatalogCard`, no large-radius classes; but 8+ page-built h1 variants, bespoke cards (transport, legal, insurance, banking), separate `/newbuilds` theme, 55 hex literals in `cinematic-home.css` |
| Logic (routes, taxonomy) | 5 | Relocation intent has five entry pages; dead search link; wrong airport-service card route; top-level category without a path |
| Functional | 4 | Insurance quote reports success without saving; 11 catalogues have no error state; hardcoded babysitter and school lists |
| Operational | 4 | Fast Track bookings have no staff screen in code; relocation plans are WhatsApp-only; hardcoded plan prices |
| UX | 5 | Filters in URL in 6 catalogues, local-only in 8; 7 catalogues without text search; Thai users get English in 62 page files; mixed Russian copy |

## Findings

### High
1. Insurance quote simulates submission (`src/pages/insurance/InsuranceQuote.tsx:43-56`): waits 1.5 s, shows success, saves nothing.
2. Fast Track bookings are written to `airport_bookings` / `airport_passengers` (`supabase/functions/notify-fasttrack-booking/index.ts:125-176`); no staff queue reads them.
3. Guest search links "ClearView" to unmounted `/clearview` (`src/lib/search/navigationIndex.ts:193`); mounted path is `/property/clearview`.
4. `airport_service` cards in life situations resolve to `/transport/airport-transfer/<id>` (`src/lib/config/entityTypes.ts:306-315,404-409`); 5 such records are mapped to `arrival`.
5. Hardcoded commercial content: relocation plans ฿15,000 / ฿50,000 and "10+ schools", ฿200k–800k (`src/pages/relocate/RelocateLandingPage.tsx:52-62,159,207`); six static schools with fees and ratings (`src/pages/education/SchoolFinderPage.tsx:36-78`); four hardcoded babysitters (`src/pages/babysitter/BabysitterIndex.tsx:22-106`).
6. No error branch for the main query in events, education, medical, beauty, fitness, cleaning, transport, legal providers, insurance, pets, banking.

### Medium
7. Relocation intent is split: `/relocate` (footer, `/discover/live`, navigator button), `/discover/relocation` (home panel, situations list), `/life/relocation` (persona signals, `src/lib/roleBlend.ts:91,103`), `/discover/live`, `/arrive` "Moving" tab. Crawl found no link labelled relocation that opens Fast Track.
8. Category `moving` ("Переезд", group `live`) has no `app_path` and no parent; the loader falls back to `#` (`src/lib/catalog/useCatalogFromDB.ts:188`).
9. Relocation paid-plan and consultation buttons open WhatsApp only (`RelocateLandingPage.tsx:187,451`); banking offers phone/website only.
10. Babysitters, pets, beauty, fitness, education and legal bookings create commercial orders of generic type `service`, parallel to `service_orders` shown in the admin inbox (`src/lib/adminInbox.ts:6-12`).
11. Filters local-only: restaurants, medical, beauty, fitness, insurance, banking, cleaning, babysitters; legal and pets read the URL but do not write it. No text search: transport, cleaning, pets, babysitters, commercial, hotels, land.
12. Page-built h1 variants: resale `text-lg font-bold`, commercial/hotels/land `text-2xl font-bold`, visa `text-xl font-bold`, newbuild landing unclassed, `/newbuilds` own theme.
13. 1,053 RU/EN-only ternaries in 62 public page files; Thai falls back to English.
14. Static taxonomy and seed relocation articles are returned when DB reads fail or are empty (`useCatalogFromDB.ts:334-386`, `useRelocationArticles.ts:40-61`).

### Low
15. Mixed Russian copy: "Fast Track", "Хаб переезда", "комьюнити", "лайфстайл", "relocation roadmap" (`ArriveClusterPage.tsx:100,149`; `RelocateLandingPage.tsx:25,49,119,165`).
16. Hardcoded paths outside `APP_ROUTES`: `SIGNAL_ROUTE`, `ExploreMoreRail`, `navigationIndex`.
17. No test proves that paths in `appRegistry`, `navigationIndex`, `navConfig` and taxonomy are mounted; goal tests check registry membership only.
18. Role-like situations (Турист, Резидент, Инвестор, Собственник) remain active in `life_situations`; public lists filter them in code.

## Fix order
1. Routes: one relocation page for every relocation entry; fix `/clearview`, airport-service card route, `moving` category; add a mounted-path test for all link registries.
2. False or dead actions: insurance quote saves a real request; relocation and banking buttons open the request sheet; Fast Track bookings get a staff queue (needs approval — operational flow).
3. Unverified content: remove hardcoded plan prices, school and babysitter lists unless the owner confirms them.
4. Catalogue behaviour: error states in 11 catalogues; filters and search in the URL everywhere.
5. Visual: one page header, shared card in transport/legal/insurance/banking, `/newbuilds` on the common shell.
6. Language: plain Russian labels, Thai texts for public pages.
7. Architecture: retire `/life/:code`, merge link registries into one source.
