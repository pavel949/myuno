import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import OwnerAccountSettings from '@/pages/owner/OwnerAccountSettings';
import { BusinessKPIWidget } from './BusinessKPIWidget';
// Domain role, not a DOM aria-role attribute.
const salesAgent = { role: 'sales_agent' as const };
const state = vi.hoisted(() => ({ language: 'en', error: false }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: state.language }) }));
vi.mock('@/hooks/useDashboardMetrics', () => ({ useDashboardMetrics: () => ({ isLoading: false, isError: state.error, data: { kpi: { occupancyRate: 35 }, ops: { openTasks: 7, activeDeals: 2, upcomingBookings: 3, staffCount: 4, openServiceRequests: 5, lowStockItems: 1 } } }) }));
afterEach(() => { cleanup(); state.language = 'en'; state.error = false; });
function Position() { const location = useLocation(); return <output aria-label="Current destination">{location.pathname}{location.search}</output>; }
it.each([
  { language: 'en', label: 'Company information' },
  { language: 'ru', label: 'Сведения о компании' },
  { language: 'th', label: 'ข้อมูลบริษัท' },
])('retains business settings navigation and query context ($language)', ({ language, label }) => {
  state.language = language;
  render(<MemoryRouter><OwnerAccountSettings /><Position /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: label }));
  expect(screen.getByLabelText('Current destination')).toHaveTextContent('/mc/settings?tab=profile');
});
it('retains operational cards in both responsive presentations for the sales role', () => {
  render(<MemoryRouter><BusinessKPIWidget {...salesAgent} /><Position /></MemoryRouter>);
  expect(screen.getAllByText('Tasks', { exact: true })).toHaveLength(2);
  expect(screen.getAllByText('Deals', { exact: true })).toHaveLength(2);
  expect(screen.getAllByText('Bookings', { exact: true })).toHaveLength(2);
  expect(screen.queryByText('Staff', { exact: true })).toBeNull();
  fireEvent.click(screen.getAllByText('Tasks', { exact: true })[0]);
  expect(screen.getByLabelText('Current destination')).toHaveTextContent('/mc/tasks');
});
it('retains the failed-read alert without advertising stale operational counts', () => {
  state.error = true;
  render(<MemoryRouter><BusinessKPIWidget {...salesAgent} /><Position /></MemoryRouter>);
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load operational metrics.');
  expect(screen.getAllByText('Tasks', { exact: true })).toHaveLength(2);
  expect(screen.queryByText('7')).toBeNull();
});
