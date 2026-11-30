import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { HomeEventsPreview } from './HomeEventsPreview';

const data = vi.hoisted(() => ({ events: [] as Record<string, unknown>[], isLoading: false, error: null as Error | null, refetch: vi.fn(), options: vi.fn() }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/lib/hotelDates', () => ({ bangkokTodayISO: () => '2026-11-30' }));
vi.mock('@/hooks/useEvents', () => ({ useEvents: (options: unknown) => { data.options(options); return data; } }));
vi.mock('./HorizontalRail', () => ({ HorizontalRail: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
const renderPreview = () => render(<MemoryRouter><HomeEventsPreview /></MemoryRouter>);
afterEach(() => { cleanup(); data.events = []; data.isLoading = false; data.error = null; data.options.mockClear(); });

it('shows active dated events only, preserves routes, and does not invent photography', () => {
  data.events = [
    { id: 'past', title_en: 'Past event', is_active: true, event_date: '2026-11-29', images: [] },
    { id: 'hidden', title_en: 'Inactive event', is_active: false, event_date: '2026-12-02', images: [] },
    { id: 'future', title_en: 'Future event', is_active: true, event_date: '2026-12-03', images: [] },
  ];
  renderPreview();
  expect(data.options).toHaveBeenCalledWith({ fromDate: '2026-11-30', limit: 12 });
  expect(screen.getByRole('link', { name: /Future event/ })).toHaveAttribute('href', '/events/future');
  expect(screen.queryByText('Past event')).toBeNull();
  expect(screen.queryByText('Inactive event')).toBeNull();
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/events');
});

it('keeps the catalogue accessible when the query fails', () => {
  data.error = new Error('offline');
  renderPreview();
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/events');
});
