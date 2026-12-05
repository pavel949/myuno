import type { ReactNode } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useListingApplication } from './useListingApplication';
import { listingOfferHref } from '@/lib/config/routes';

const boundary = vi.hoisted(() => ({ backend: vi.fn(() => { throw Error('Backend access forbidden for public entry QA'); }) }));
const navigation = { path: '' };
function RouteProbe() { const location = useLocation(); navigation.path = location.pathname + location.search; return null; }

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: new Proxy({}, { get: boundary.backend }) }));
beforeEach(() => { localStorage.clear(); boundary.backend.mockClear(); navigation.path = ''; });
afterEach(() => { cleanup(); localStorage.clear(); });
const open = (path: string) => renderHook(() => useListingApplication(), { wrapper: ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}<RouteProbe /></MemoryRouter> });

it.each(['rent', 'sale', 'experience', 'service'] as const)('admits canonical %s entry in the actual listing hook without a backend write', offer => {
  const { result } = open(listingOfferHref(offer));
  expect(result.current.draft.offer).toBe(offer);
  expect(result.current.draft.listing_type).toBe(offer === 'rent' || offer === 'sale' ? 'property' : 'service');
  expect(result.current.currentStep).toBe(0);
  expect(boundary.backend).not.toHaveBeenCalled();
});
it('does not admit the retired plural experience parameter', () => {
  expect(open('/list-with-us?offer=experiences').result.current.draft.offer).toBeUndefined();
});
it('preserves the existing saved offer when returning with continue=true', () => {
  localStorage.setItem('listing_application_draft', JSON.stringify({ offer: 'service', title_en: 'Synthetic saved draft' }));
  const { result } = open('/list-with-us?offer=experience&continue=true');
  expect(result.current.draft).toMatchObject({ offer: 'service', title_en: 'Synthetic saved draft' });
});


it('keeps an anonymous draft local without reaching the backend', async () => {
  const { result } = open(listingOfferHref('experience'));
  await act(async () => { await result.current.saveDraft(); });
  expect(JSON.parse(localStorage.getItem('listing_application_draft')!)).toMatchObject({ offer: 'experience' });
  expect(boundary.backend).not.toHaveBeenCalled();
});
it('denies anonymous submission before backend access and retains an exact sign-in return', async () => {
  const { result } = open(listingOfferHref('experience'));
  let saved: boolean | undefined;
  await act(async () => { saved = await result.current.submitApplication(); });
  expect(saved).toBe(false);
  expect(navigation.path).toBe('/auth?redirect=%2Flist-with-us%3Fcontinue%3Dtrue');
  expect(JSON.parse(localStorage.getItem('listing_application_draft')!)).toMatchObject({ offer: 'experience' });
  expect(boundary.backend).not.toHaveBeenCalled();
});
