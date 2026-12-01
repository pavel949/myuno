# Shared lists in every filter, district clean-up, and retiring /life/:code

## What the data shows (checked today)

| Filter | Values stored in records | Shared list | Verdict |
|---|---|---|---|
| Bedrooms | numbers 1–5 | studio, 1, 2, 3, 4, 5+ | Match. Safe to switch. |
| Pool | private, shared, empty | private, infinity, plunge, shared, none | Match. Safe to switch. |
| Parking | street, garage, empty | garage, carport, open, street, none | Match. Safe to switch. |
| Transmission | automatic, manual | automatic, manual | Match. Safe to switch. |
| Fuel | petrol, diesel, hybrid, electric | same four | Match. Safe to switch. |
| Yacht type | motor_yacht, catamaran, speedboat, superyacht | 12 entries, three of them duplicated in two spellings | Match, but the shared list needs de-duplication on screen. |
| Cuisine | free text: "Thai", "thai", "Thai Fine Dining", "Seafood / International", "Steakhouse", "Grill" | 14 entries, no steak/grill | Partial. Needs tolerant matching, plus one new entry. |
| Event category | beach_club, cultural, sports_fitness, dj_party, nightlife, sports, music_live, dining, festival | concert, party, festival, sports, exhibition, workshop, networking | Mismatch: only 4 of 41 events would match. The shared list must be corrected first. |

Districts:
- Rental and sale objects: every stored district already resolves to the shared list. No record clean-up needed there.
- Restaurants: "Old Town" (6 records), "Kalim" (2), "Wichit" (1) and "Panwa" (1) are outside the shared list. 15 records carry Bangkok, Pattaya or Samui areas.
- Tours and experiences: 110 of 116 have no district, but most have a street address or pier name. "Wichit" and "Ratsada" are stored and missing from the shared list.
- Yachts: all 97 boats (4 providers) have no district, no address and no departure point. Only one description names a place.

Old Life OS address:
- `/life/:code` holds 16 guided intros (recognition, reassurance, "what matters", "what next"), one per situation, none tied to a scenario. Guests can read them.
- Four places still link to it: the tourist personal hint, two "active situation" banners and the "what next" buttons.

## Steps

### 1. Filters that already match — switch to the shared lists
- Bedrooms, pool, parking in rental and sale search; transmission and fuel in car rental.
- Each filter shows the shared names in the visitor's language. A stored value outside the list is treated as unknown and never widens results (same rule as districts).
- Remove the private copies in the search bar, the property filter options and the transport sidebar.

### 2. Yacht type
- Read the shared list, merge duplicate spellings on screen (motor-yacht / motor_yacht), and show only types that have boats. No empty filter chips.

### 3. Cuisine
- Match by cuisine name inside the stored text, case-insensitive: "Thai Fine Dining" counts as Thai, "Seafood / International" as both.
- Data change: add one shared entry "Стейк и гриль / Steak & grill" so "Steakhouse" and "Grill" are reachable.
- "Contemporary" and "Fine Dining" stay under "All" only: they are not cuisines.

### 4. Event category
- Data change: correct the shared event list to the categories actually used by events (beach club, cultural, sports and fitness, DJ party, nightlife, live music, dining, festival, sports), with Russian and English names. Unused entries are switched off, not deleted.
- Then switch the events filter and the event form to that list.

### 5. Districts — additions and clean-up (you approved)
- Add to the shared list: Old Town (Старый город), Kalim (Калим), Wichit (Вичит), Ratsada (Ратсада).
- Add alternative spellings to existing entries so they resolve without touching records: "Panwa" → Cape Panwa, "Cherng Talay" → Cherngtalay, "Rassada" → Ratsada.
- Rewrite only the two restaurant records with a non-standard spelling ("Panwa", "Cherng Talay"). Old values are saved in a rollback note.
- Leave alone: Bangkok, Pattaya and Samui restaurants (other cities), and two restaurants whose district and area contradict each other. I list them for your team to decide.

### 6. Districts for tours and experiences
- Fill the district only where the stored address or pier names it: Chalong Pier → Chalong, Ao Po → Ao Po, Royal Phuket Marina → Koh Kaew, Rassada Pier → Ratsada, Ao Yon Marina → Cape Panwa, and addresses naming Patong, Kathu, Kamala, Kata, Karon, Rawai, Nai Harn, Cherngtalay, Phuket Town.
- "Hotel pickup", "contact provider", Khao Lak and Ao Nang departures stay empty.
- Add an area filter to the tours and experiences catalogues from the shared list.

### 7. Marinas and yachts
- Add a shared list of departure points, each tied to its district: Royal Phuket Marina, Phuket Boat Lagoon, Ao Po Grand Marina, Phuket Yacht Haven, Chalong Pier, Ao Yon.
- Add a "Departure point" filter to the yacht catalogue. It appears only once at least one boat has a departure point.
- Boats get a departure point only from a real source. Today there is none for 96 of 97 boats, so I need from you which marina each of the 4 providers sails from. Until then the boats stay without one.

### 8. Smaller items
- Home page district tiles: names come from the shared list; the four featured districts stay as chosen.
- Merge the two property filter helpers: both read districts, pool and parking from the shared lists; the private district name table in the property code is replaced by the shared one in the 11 files that use it.
- Guard test: fails when a new private list of districts, bedrooms, pool, parking, cuisines, yacht types, event categories, transmission or fuel appears outside the shared-list modules.

### 9. Retire /life/:code
- Show the guided intro (recognition, reassurance, "what matters", "what next") on the situation page, read from the same records.
- "What next" buttons open situation pages and skip situations hidden from guests.
- `/life/:code` and `/life-flow/:code` redirect to the matching situation page; relocation opens the relocation page; an unknown or hidden code opens the Life OS list. No visitor lands on a missing page.
- Repoint the four remaining links, then remove the old page.
- The link check test gains a case for the old addresses.

### 10. Verification
- Tests for each matching rule, using the stored values from the table above as cases.
- Browser pass at phone and computer widths: each filter returns the expected records, old addresses redirect.
- Rollback note for every data change in `docs/hardening/rollback/`.

## Data changes in this plan
All are additive or reversible, on the live database (preview and the site share it):
1. Shared lists: 4 districts, alternative spellings, 1 cuisine, event categories, marinas.
2. Restaurants: 2 spelling fixes.
3. Tours and experiences: district filled from the stored address.
No orders, bookings, prices, accounts or permissions are touched. Nothing is published without your word.

## Technical details
- Lists live in `lookup_values`; new type `marina` with `metadata.district`; aliases in `metadata.aliases`, read by `resolveDistrictKey`.
- New generic matcher next to `src/lib/taxonomies/districts.ts` for keyed lists; cuisine uses whole-word matching against list names.
- Filters read through `useTaxonomy`; `usePropertyQuickFilters` drops its own district load in favour of `useDistricts`; `getDistrictLabel` in `propertyTaxonomy.ts` delegates to the shared list.
- Guided intro reuses `useLifeOSRoute` and the existing `life-flow` blocks inside `SituationDetailPage`; redirects use `CanonicalPublicRedirect` and `situationUrls`.
- Data writes go through data statements with a rollback file; no schema change is needed (`yachts.location_name` already exists for the departure point).

## Optional ideas
- Ask providers to pick a district and departure point in their listing form, so new records never arrive empty.
