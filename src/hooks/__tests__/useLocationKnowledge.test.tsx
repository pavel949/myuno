import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Tables } from '@/integrations/supabase/types';
import { useKnowledgeArticle, useKnowledgeBySection, useKnowledgeSections } from '../useLocationKnowledge';

const state = vi.hoisted(() => ({ language: 'en', city: 'synthetic-city' as string | null, rows: [] as unknown[], error: null as Error | null, filters: vi.fn(), from: vi.fn() }));
vi.mock('@/contexts/LocationContext', () => ({ useLocation: () => ({ currentCity: state.city ? { id: state.city } : null }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: state.language }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (...args: unknown[]) => state.from(...args) } }));
const row: Tables<'location_knowledge'> = { id: 'synthetic-article', city_id: 'synthetic-city', section: 'overview', slug: 'sample', title_en: 'English', title_ru: 'Русский', content_en: 'EN body', content_ru: 'RU body', summary_en: 'EN summary', summary_ru: 'RU summary', icon: null, sort_order: 2, is_published: true, created_at: '2026-01-01', updated_at: '2026-02-01' };
let client: QueryClient;
function wrapper({ children }: { children: React.ReactNode }) { return <QueryClientProvider client={client}>{children}</QueryClientProvider>; }
beforeEach(() => {
  state.language = 'en'; state.city = 'synthetic-city'; state.rows = [row]; state.error = null; state.filters.mockReset(); state.from.mockReset();
  const chain = { select: () => chain, eq: (key: string, value: unknown) => { state.filters(key, value); return chain; }, order: async () => ({ data: state.rows, error: state.error }), maybeSingle: async () => ({ data: state.rows[0] ?? null, error: state.error }) };
  state.from.mockReturnValue(chain);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => { cleanup(); client.clear(); });
const hooks = [
  ['sections', () => useKnowledgeSections(), false],
  ['section', () => useKnowledgeBySection('overview'), false],
  ['article', () => useKnowledgeArticle('overview', 'sample'), true],
] as const;
it.each(hooks)('localizes %s and retains city/published scope', async (_name, useQuery, single) => {
  state.language = 'ru';
  const { result } = renderHook(() => useQuery(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  const data = result.current.data; const item = Array.isArray(data) ? data[0] : data;
  expect(item).toMatchObject({ id: row.id, title: 'Русский', content: 'RU body', summary: 'RU summary', sort_order: 2 });
  expect(item).toEqual(expect.objectContaining(single ? { updatedAt: row.updated_at } : {}));
  if (!single) expect(item).not.toHaveProperty('updatedAt');
  expect(state.filters).toHaveBeenCalledWith('city_id', 'synthetic-city');
  expect(state.filters).toHaveBeenCalledWith('is_published', true);
  if (_name !== 'sections') expect(state.filters).toHaveBeenCalledWith('section', 'overview');
  if (single) expect(state.filters).toHaveBeenCalledWith('slug', 'sample');
});
it.each(hooks)('keeps fallback and empty-field behavior for %s', async (_name, useQuery) => {
  state.language = 'ru'; state.rows = [{ ...row, title_ru: '', content_ru: null, content_en: null, summary_ru: '', sort_order: null }];
  const { result } = renderHook(() => useQuery(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  const data = result.current.data; const item = Array.isArray(data) ? data[0] : data;
  expect(item).toMatchObject({ title: 'English', content: '', summary: 'EN summary', sort_order: 0 });
});
it.each(hooks)('keeps failures distinct from empty results for %s', async (_name, useQuery) => {
  state.error = new Error('Synthetic read failure');
  const { result } = renderHook(() => useQuery(), { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error).toBe(state.error);
});
it.each(hooks)('does not query without a current city for %s', async (_name, useQuery) => {
  state.city = null;
  const { result } = renderHook(() => useQuery(), { wrapper });
  expect(result.current.fetchStatus).toBe('idle'); expect(state.from).not.toHaveBeenCalled();
});
it.each(['en', 'th'])('preserves English content for %s', async language => {
  state.language = language;
  const { result } = renderHook(() => useKnowledgeArticle('overview', 'sample'), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toMatchObject({ title: 'English', content: 'EN body', summary: 'EN summary', updatedAt: row.updated_at });
});
it.each(hooks)('preserves settled empty results for %s', async (_name, useQuery, single) => {
  state.rows = [];
  const { result } = renderHook(() => useQuery(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual(single ? null : []);
});
