# src/lib/listing

- "Post a listing" offers rent, sale, experience and service from `src/lib/listing/listingOffers.ts`, saves through `buildListingApplicationPayload` into `listing_applications` (stored type stays property/service; answers in `draft_data`) and takes categories only from shared lists and catalogue tables; a second application store or private category list would detach applications from the catalogues.
