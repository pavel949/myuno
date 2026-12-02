import type { ReactNode } from 'react';
import { cleanup, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useListingApplication } from './useListingApplication';
import { listingOfferHref } from '@/lib/config/routes';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: new Proxy({}, { get() { throw Error('Backend access forbidden for public entry QA'); } }) }));
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); localStorage.clear(); });
const open = (path: string) => renderHook(() => useListingApplication(), { wrapper: ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter> });

it.each(['rent', 'sale', 'experience', 'service'] as const)('admits canonical %s entry in the actual listing hook without a backend write', offer => {
  const { result } = open(listingOfferHref(offer));
  expect(result.current.draft.offer).toBe(offer);
  expect(result.current.draft.listing_type).toBe(offer === 'rent' || offer === 'sale' ? 'property' : 'service');
  expect(result.current.currentStep).toBe(0);
});
it('does not admit the retired plural experience parameter', () => {
  expect(open('/list-with-us?offer=experiences').result.current.draft.offer).toBeUndefined();
});
it('preserves the existing saved offer when returning with continue=true', () => {
  localStorage.setItem('listing_application_draft', JSON.stringify({ offer: 'service', title_en: 'Synthetic saved draft' }));
  const { result } = open('/list-with-us?offer=experience&continue=true');
  expect(result.current.draft).toMatchObject({ offer: 'service', title_en: 'Synthetic saved draft' });
});
