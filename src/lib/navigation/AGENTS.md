# src/lib/navigation rules
- Relocation situation links resolve to the relocation page through `situationLandingMap.ts`, and link registries are tested against mounted routes (`src/test/navigation/linkRegistriesMounted.test.ts`); one entry per intent prevents labels opening unrelated or missing pages.
