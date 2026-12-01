# Life OS discover audit and shared filter lists

## What was checked

- Code of every `/discover*` page, its data hooks and link builders.
- The pages opened in a browser at 1219px and 384px (guest, Russian): `/discover`, `/discover/situations`, `/discover/live`, `/discover/services`, `/discover/family`, two unknown addresses, `/navigator`, `/life`.
- Code of the filter and search controls in every marketplace catalogue.
- Read-only queries on the shared lists and on the district values stored in records.

Not checked: signed-in views, Thai and English rendering, catalogues hidden from guests by the reduced storefront mode.

## Part 1. Life OS discover: findings

### Routes

| Address | What opens | Data |
|---|---|---|
| `/discover` | Goal hub, 6 tiles | static config (`goalEntries.ts`) |
| `/discover/stay`, `/live`, `/buy`, `/services` | Goal pages | static config; services read the database catalogue |
| `/discover/situations` | Life OS list | `life_situations` (database) |
| `/discover/:code` | Situation page | database |
| `/discover/:code/:scenario` | Scenario page | database |
| `/navigator`, `/catalog`, `/categories`, `/life` | redirect to `/discover` | — |
| `/life/:code` | older separate page (`LifeFlowPage`) | separate fallback logic |

Confirmed problems:

1. Two front doors with different content. The top menu item "Жизнь на острове" and the hub tile "Жизнь на острове" both exist, but `/discover` is a static goal hub while `/discover/situations` is the real Life OS list. `/discover/live` is a third, static "Переезд и жизнь" page with its own 6 links.
2. `/life/:code` is a parallel older page; its Back button always goes to the home page, not to the previous page.
3. On a situation page, a failed load of the situation looks the same as "Ситуация не найдена". A failed or still-loading scenario list simply disappears.
4. Scenario page breadcrumbs skip the situation level (they jump back to the full list).
5. The `situation` address parameter is read but not applied to the list.
6. Relocation and three partner situations use fixed destinations that drop any filter passed with the link.
7. Unknown addresses show a proper "not found" message with a link back (works as intended).
8. Links collected from `/discover/situations` were checked against mounted pages: all exist except `/for/halal` and `/property/for/halal`, which depend on a wildcard page and still need to be opened and confirmed.

### Layout and wording (seen in the browser)

1. On a phone the search field is squeezed to about 150px next to the "Я | не указано" control; the placeholder is cut to "Напри".
2. The page mixes four different block types in one column: an icon grid "Для вас сейчас", plain situation rows, card grids titled "Мини-приложения для вас", and section captions. Situation rows have two different heading sizes ("Приезд на остров" vs "Короткий визит").
3. Cards carry two labels for the same thing: "Для: Турист" and "Роль: Гость". "Мини-приложения" is internal wording.
4. Only some situations have a description line; "Срочная помощь" and "Впервые на Пхукете" have none.
5. Icon captions break mid-word on a phone ("Мероприяти-я").
6. "План переезда за 9 шагов" and "Показать на карте" sit above the list and compete with the search.
7. Small touch targets: the clear-search button and the older Back button are under 44px.
8. Text for Thai falls back to English in several places (20 RU/EN-only switches on the situation page, 13 on the scenario page).

## Part 2. Shared lists in filters: findings

### Which shared lists exist

| Concept | Shared list today | State |
|---|---|---|
| Districts | `lookup_values`, type `district` | 22 active values, RU/EN names; 6 of them have no city set |
| Districts (alternative tables) | `city_areas`, `locations` | both empty, not used by any page |
| Cities | `cities` | 5 rows, only Phuket active |
| Service categories | `categories` + `category_groups` | 91 / 15, read by Services and Life OS |
| Property type, amenities, views, pool, parking and 50 more lists | `lookup_values` | 406 values in total |
| Experience categories | `experience_categories` | used by Experiences |
| Product categories | `marketplace_categories` | used by Market |
| Filter definitions per vertical | `catalog_facet_definitions` | 16 rows, no page reads them |
| Currencies | `currencies.ts` + rate lookup | used across the app |

### Where filters do not use them

| Catalogue | Filter | Source today |
|---|---|---|
| Rent / property search | type, district, amenities | shared list |
| Rent / property search | bedrooms, pool, parking, ownership | local lists, although shared lists exist |
| Property search sheet | suggested areas | local list; uses `bangtao`, shared key is `bang-tao` |
| Resale | district, type | static file copy of the district list; local type list |
| Newbuilds | district | taken from loaded projects |
| Commercial, land, hotels | type, licence, stars | static file |
| Restaurants | cuisine, area | local lists; shared `cuisine` list (14) exists; "Bang Tao" filters by `Cherngtalay` |
| Yachts | type | local list of 4; shared `yacht_type` list has 12 |
| Events | category | local list; shared `event_category` list exists |
| Gyms, beauty, medical, education, cleaning, insurance, legal | category | local lists |
| Transport / car rental | transmission, fuel, seats | local lists; shared lists exist |
| Pharmacy | category, features | shared hardcoded file (`filterRegistry.ts`) |
| Flowers | category, occasion, colour | shared list |
| Services | category | shared list |
| Experiences | category | shared list |
| Market | category | shared list |
| Home page district tiles | districts | local list |

Also confirmed:

- Two different hooks share the name `usePropertyFilterOptions` (one in `hooks/usePropertyFilterOptions.ts`, one in `hooks/useDynamicFilterOptions.ts`).
- Records store the district as free text in English ("Bang Tao", "Layan"), not the shared key. Restaurants hold spelling variants ("Cherng Talay" and "Cherngtalay") and values outside the shared list ("Old Town", "Panwa", "Kalim", "Wichit", plus Bangkok, Pattaya and Samui areas). Tours, experiences and yachts have almost no district filled in (110 of 116 tours empty, all 97 yachts empty).
- An unknown price band passes every result instead of none (`filterUtils.ts`); an unknown education category silently becomes "all".
- About 49 source files contain hand-typed district names; most are landing-page text, not filters.

## Proposed work

Order is by user impact. Routes stay as they are; nothing is published without your word.

### Step 1. Life OS list page (layout only)

- Search field takes the full width on a phone; the "Я" control moves to its own row.
- One row style for every situation: title, one-line description, service count. Missing descriptions are shown as absent, not invented.
- One card style for services inside a section; a single audience label; "Мини-приложения для вас" renamed to plain wording ("Сервисы для вас").
- Captions wrap by word; all controls at least 44px.
- "План переезда" and "Показать на карте" move below the search as secondary links.

### Step 2. Life OS routes and states

- Separate "could not load" from "not found" on situation and scenario pages, with a retry button.
- Scenario breadcrumbs: Жизнь на острове → situation → scenario.
- Apply or remove the unused `situation` address parameter.
- `/life/:code` redirects to the matching `/discover/:code`; the older page is retired from public links.
- Open and confirm `/for/halal` and `/property/for/halal`; fix if they do not render.
- Extend the existing link test so Life OS destinations are checked against mounted pages.

### Step 3. One front door

Recommended: keep `/discover` as the short goal hub, and make its "Жизнь на острове" tile and the top menu item both open `/discover/situations`; fold the six links of `/discover/live` into the "Переезд" and "Быт" situations so there is one Life OS list. Reason: one place to maintain, and the list is already driven by the database.

### Step 4. Districts from one list in every filter

- One shared district hook over `lookup_values` (the only populated source), with a pure matcher that maps a stored value to a shared key and reports unmatched values as unknown, never as "all".
- Replace local district lists in: property search sheet, resale, restaurants, home page district tiles, newbuilds (keep "only districts that have projects", but names and order from the shared list).
- Remove the static district copy as a filter source; keep it only as a fallback when the list fails to load, shown as a load error.
- Tests: `bangtao`, "Bang Tao", "Cherng Talay" resolve to the right key; an unknown value does not widen results.

### Step 5. Other option lists from shared lists

- Property: bedrooms, pool, parking, ownership read their shared lists; merge the two `usePropertyFilterOptions` hooks into one.
- Restaurants cuisine, yacht type, event category, vehicle transmission and fuel read their shared lists.
- Gyms, beauty, medical, education, cleaning, insurance, legal, pharmacy: where a shared list exists it is used; where none exists the local list stays and is recorded as a gap. No new lists are invented.
- Unknown price band and unknown category stop meaning "all".

### Step 6. Guard

A test that fails when a catalogue page declares a local district, cuisine or property-type list, so copies do not come back. Rule recorded in `AGENTS.md`.

## Needs your permission (not part of the steps above)

- Cleaning stored district values in records (for example "Cherng Talay" → "Cherngtalay", restaurants outside Phuket). This changes live data.
- Adding missing districts to the shared list ("Old Town", "Kalim", "Wichit", "Ratsada") and setting the city on the 6 districts without one.
- Filling in districts for tours, experiences and yachts — the values are unknown and must come from you or the providers.

## Optional ideas

- Use `catalog_facet_definitions` to drive which filters each catalogue shows. It has 16 rows and no reader today; adopting it is a larger change than this plan needs.
- Move district guides (prices, yields) out of the static file into the database.

## Technical details

- Shared district hook: built on existing `useTaxonomy('district')`; no new table, no new client. Matcher is a pure function in `src/lib/taxonomies/` with unit tests.
- Filter values written to the address stay as shared keys; the matcher converts to the stored text when querying, so no data change is required for Steps 4–5.
- Life OS changes stay in `src/components/navigation/v3`, `src/pages/discover`, `src/lib/lifeos`, `src/lib/navigation`; titles and order stay in `life_situations` per the existing folder rule.
- Catalogue pages keep `MiniAppLayout`, the shared grid and card; vertical request/booking semantics are untouched.
- No migrations, no edge function changes, no production writes in Steps 1–6.
- Checks: unit tests per step, link registry test, browser pass at 384px and 1280px on each changed page.
