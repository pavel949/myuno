# src/test rules
- `setup.ts` mocks `useSharedList` to an empty settled list; a test that needs shared-list entries mocks the hook itself, so no test reads live reference data.
