# "Post a listing" page: one flow for rent, sale, experiences and services, plus the 12 design findings

## What the review found (confirmed in code and data)

The page `/list-with-us` is one 7-step form (`ListingWizard`) that saves to the existing `listing_applications` table, which staff already see in the admin inbox.

1. **The choices do not match what the platform lists.** The first step offers "Rent out a home", "Offer a service" and "Sell products". There is no way to offer a property for sale and no "Experiences" choice (tours hide inside the service list).
2. **Categories are private copies.** The form holds its own short lists: 5 property types, 6 service categories, 6 product categories. District is free text. None of them read the shared lists the catalogues now filter by, so an application cannot be matched to a catalogue category or district.
3. **No subcategories at all.** The form stores one category value; the 4 applications in the table have empty service and product categories.
4. **Price is always "per night"** for property, with no rental term (daily, monthly, yearly) and no sale price.
5. **Flow defects.** The close button leads back to the same page. After sign-in the form returns with `?continue=true`, but nothing reads it, so the person restarts at step 1. Texts are Russian/English only (no Thai) and the confirmation messages are English only.
6. **No status for the applicant.** The status page shows company applications only, not listing applications, although applicants are allowed to read their own.
7. **Parallel entry points are not linked.** Company applications (`/become-partner`), owner onboarding, the "sell a property" request page, the developer portal and item sales (`/sell`) all exist, but this page does not point to them.
8. **Approval grants a role only.** A database trigger gives the applicant the owner or vendor role on approval. No app code fills the "created listing" links on the application. This plan does not change that (see Not in this plan).

## What you will get

### Step 1: four choices that mirror the marketplaces

```text
What would you like to list?

[ Rent out a property ]   daily, monthly or yearly
[ Sell a property ]       resale home, land, commercial
[ Experiences ]           tours, yachts and boats, events
[ Services ]              home, beauty, health, transport and more

Other ways to work with us
  Developer with a new project  -> developer portal application
  Register a company as partner -> partner application
  Sell a personal item          -> item sale page
```

"Sell products" leaves the main choices and becomes the "Sell a personal item" link, because products are not one of the listing types you named. The one existing product application stays untouched and readable by staff.

### Steps 2 to 7: same order for every type, fields that fit the type

Order for all four: Category -> Basics (title, description, translation) -> Details -> Photos -> Price -> Contact -> Review.

| | Rent | Sale | Experiences | Services |
|---|---|---|---|---|
| Category | property type | property type | experience category | service group, then category |
| Subcategory | rental term: daily / monthly / yearly | ownership form | tour or boat type where the category has one | category within the group |
| Details | bedrooms, bathrooms, guests | bedrooms, bathrooms, area | duration, group size | duration (optional), areas served |
| Place | district + address | district + address | meeting district or departure point | districts served |
| Price | per night / per month / per year, following the term | asking price | per person or per group | fixed, "from", or on request |

Every list in the form (property types, districts, departure points, ownership forms, experience and tour types, service groups and categories) is read from the same shared lists the catalogues use. A value outside the shared list cannot be chosen, so an application always lands in an existing category.

### Flow fixes
- Close returns to the page the person came from (or home), keeping the draft.
- After sign-in the form reopens on the review step with the draft intact.
- All texts in Russian, English and Thai, in the restrained service tone used elsewhere; confirmations localized.
- Partner menu links ("For owners", "For experience providers" and so on) open the form with the matching choice preselected.
- The finish screen links to the status page, which will also list the person's listing applications with status and the reviewer's reason when one was given.

### Staff view
The inbox entry for a listing application shows the offer (rent, sale, experience, service), category, subcategory, term and district, read from the saved application. No new inbox, no new request store.

### The 12 design findings
All cleared without changing how the screens look, apart from two labels moving from 11px to the nearest size on the type scale (12px):
- Catalogue header (3) and yacht guest field (1): fixed widths replaced with shared width tokens.
- Catalogue card badge (2), app tile label (1), Life OS role button (1): literal sizes replaced with scale sizes; the badge width handled by insets.
- Rental search styles (4): two competing rule blocks for the same search form merged into one with the values in effect today.

## Build order
1. Confirm the shared lists hold what the table above needs (category and subcategory structure for services, experience and tour types, ownership forms). Where a list is missing or empty, the field is left out rather than invented, and I report it.
2. One definition file for the four offers: fields, list sources, price units, labels. Tests for the rule "offer + answers -> saved application".
3. Rebuild the steps on that definition; remove the private lists; extend the existing guard test so new private lists in this form fail.
4. Flow fixes (close, resume after sign-in, preselected choice, localization).
5. Applicant status and staff inbox display.
6. Clear the 12 design findings; run the design check until it reports none.
7. Check in the browser on phone and desktop for all four offers with the save call stubbed, so no application is written to production.

## Not in this plan
- Turning an approved application into a live listing automatically. Today approval only grants a role; creating real property or service records is a production business flow and needs a separate decision.
- Changing who may submit or approve applications.
- Publishing. Nothing goes live until you say so.

## Technical details
- **No schema change.** `listing_type` stays `property | service | product`. Rent and sale save as `property`; experiences and services save as `service`. The precise offer, category key, subcategory key, rental term, price unit and districts are saved inside the existing `draft_data`, and the existing summary columns (`property_type`, `service_category`, `district`, `estimated_price`, `currency`) receive canonical keys instead of private ones. Existing rows keep working: a row without an offer is shown by its `listing_type`.
- New `src/lib/listing/listingOffers.ts` (offer definitions) and a payload builder used by `useListingApplication` for both draft save and submit, replacing the two duplicated payload blocks.
- Lists come through existing hooks: `useSharedList` / `useDistricts` over `lookup_values` (`property_type`, `district`, `marina`, `ownership_form`, `experience_category`, `tour_type`, `yacht_type`) and the `category_groups` / `categories` tables for services. No new table, enum, hook family or client.
- Files touched: `src/components/listing-wizard/*`, `src/hooks/useListingApplication.ts`, `src/pages/partner/PartnerStatusPage.tsx`, `src/lib/adminInbox.ts` (display fields only), `src/lib/config/routes.ts` (preselect helper), `src/components/nav/ConsumerHeader.tsx`.
- Design findings: `FeatureLayout.tsx`, `CatalogCard.tsx`, `NavigatorPageV3.tsx`, `AppTile.tsx`, `YachtsIndex.tsx`, `rental-landing.css`, with two width tokens added to `src/styles/tokens.css`.
- The existing insert rule allows only draft rows owned by the signed-in person or anonymous; the form keeps submitting as a signed-in person, unchanged.

## Optional ideas
- Two nullable columns on `listing_applications` (`offer`, `category_key`) so staff can filter the inbox by rent / sale / experience without opening each entry. Additive migration on the live database; only if you want that filter.
