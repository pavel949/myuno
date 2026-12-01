import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import EventsIndex from './EventsIndex';

vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/hooks/useEvents', () => ({
  useEvents: () => ({
    isLoading: false,
    events: [
      { id: 'cheap', title_en: 'Beach party', title_ru: 'Пляжная вечеринка', price: 500, event_date: '2030-01-02', category: 'beach_club' },
      { id: 'pricey', title_en: 'Gala show', title_ru: 'Гала-шоу', price: 3000, event_date: '2030-01-01', category: 'nightlife' },
    ],
  }),
}));
vi.mock('@/hooks/useSharedList', () => {
  const options = [{ key: 'beach_club', labelEn: 'Beach clubs', labelRu: 'Пляжные клубы' }, { key: 'nightlife', labelEn: 'Nightlife', labelRu: 'Ночная жизнь' }];
  return { useSharedList: () => ({ options, isLoading: false, isError: false }) };
});
vi.mock('@/hooks/usePersonaFilter', () => ({ usePersonaFilter: () => ({ applyFilter: (rows: unknown[]) => rows }) }));
vi.mock('@/components/crosssell', () => ({ CrossSellSection: () => null }));
vi.mock('@/components/filters', () => ({ withGeoSection: (config: unknown) => config }));
vi.mock('@/lib/adapters/vertRowToMarker', () => ({ vertRowsToMarkers: () => [] }));
vi.mock('@/components/miniapp/CatalogCard', () => ({ CatalogCard: ({ title }: { title: string }) => <li>{title}</li> }));
vi.mock('@/components/miniapp/MiniAppLayout', () => ({
  MiniAppLayout: ({ searchValue, onSearchChange, sortOptions, sortValue, onSortChange, selectedCategory, onCategoryChange, children }: {
    searchValue: string; onSearchChange: (value: string) => void;
    sortOptions: { id: string; labelEn: string }[]; sortValue: string; onSortChange: (value: string) => void;
    selectedCategory: string; onCategoryChange: (value: string) => void; children: ReactNode;
  }) => <main>
    <input aria-label="Search" value={searchValue} onChange={event => onSearchChange(event.target.value)} />
    <select aria-label="Sort by" value={sortValue} onChange={event => onSortChange(event.target.value)}>
      {sortOptions.map(option => <option key={option.id} value={option.id}>{option.labelEn}</option>)}
    </select>
    <button onClick={() => onCategoryChange('nightlife')}>Nightlife</button>
    <output data-testid="category">{selectedCategory}</output>
    <ul>{children}</ul>
  </main>,
}));

function Address() {
  const location = useLocation();
  return <output data-testid="url">{location.pathname + location.search}</output>;
}
const mount = (url: string) => render(
  <MemoryRouter initialEntries={[url]}><Routes><Route path="/events" element={<><EventsIndex /><Address /></>} /></Routes></MemoryRouter>,
);
const titles = () => screen.getAllByRole('listitem').map(item => item.textContent);

afterEach(cleanup);

describe('events catalogue keeps its state in the address', () => {
  it('restores search, category and sort from a shared link', () => {
    mount('/events?q=gala&cat=nightlife&sort=price_high');
    expect(screen.getByLabelText('Search')).toHaveValue('gala');
    expect(screen.getByTestId('category')).toHaveTextContent('nightlife');
    expect(screen.getByLabelText('Sort by')).toHaveValue('price_high');
    expect(titles()).toEqual(['Gala show']);
  });

  it('shows only events of the selected shared category, and none for a category outside the list', () => {
    mount('/events?cat=beach_club');
    expect(titles()).toEqual(['Beach party']);
    cleanup();
    mount('/events?cat=unknown');
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('writes sort, search and category to the address', () => {
    mount('/events');
    expect(titles()).toEqual(['Gala show', 'Beach party']);
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'price_low' } });
    expect(titles()).toEqual(['Beach party', 'Gala show']);
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'beach' } });
    fireEvent.click(screen.getByRole('button', { name: 'Nightlife' }));
    const url = screen.getByTestId('url').textContent ?? '';
    expect(url).toContain('sort=price_low');
    expect(url).toContain('q=beach');
    expect(url).toContain('cat=nightlife');
  });

  it('falls back to the soonest-first order for an unknown sort', () => {
    mount('/events?sort=whatever');
    expect(screen.getByLabelText('Sort by')).toHaveValue('date_asc');
    expect(titles()).toEqual(['Gala show', 'Beach party']);
  });
});
