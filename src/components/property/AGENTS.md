# src/components/property

- Public property cards (rent, resale, new builds, commercial, hotels, land) take frame, photo ratio, body spacing, title and price type from `propertyCardStyles.ts`; per-card or page CSS overrides of these make the marketplaces drift apart. Each card keeps its own facts, links and domain semantics.
- Property catalogue results scroll sideways at every viewport through the shared `property-card-rail` class, with a visible desktop scrollbar; a per-page copy of the rail CSS would only load on some routes.
