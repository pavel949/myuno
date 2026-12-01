# src/lib/taxonomies rules
- District filters read the shared district list through `useDistricts` and compare stored text with `districts.ts`; a value outside the list is unknown and never widens results, so catalogues cannot drift into private area lists.
