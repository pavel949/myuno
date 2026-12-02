import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { GuestMessagesBlock } from '@/components/guest/dashboard/GuestMessagesBlock';
import { InvestorQuickActions } from '@/components/investor/dashboard/InvestorQuickActions';
import { SellSuccessStep } from '@/components/sell-wizard/steps/SellSuccessStep';
import { mapEducationToCatalogCard } from '@/lib/adapters/catalogCardAdapters';
import { propertyCalendarHref } from '@/lib/owner/propertyNavigation';

vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));

describe('repaired entry points', () => {
  it('opens the existing guest message route with a native link', async () => {
    render(<MemoryRouter initialEntries={['/my-stay']}><Routes>
      <Route path="/my-stay" element={<GuestMessagesBlock unreadCount={2} />} />
      <Route path="/messages" element={<h1>Message centre</h1>} />
    </Routes></MemoryRouter>);
    const link = screen.getByRole('link', { name: /messages/i });
    expect(link).toHaveAttribute('href', '/messages');
    fireEvent.click(link);
    expect(await screen.findByRole('heading', { name: 'Message centre' })).toBeVisible();
  });

  it('uses the mounted investment catalogue and the in-page applications section', () => {
    render(<MemoryRouter><InvestorQuickActions /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Browse Projects' })).toHaveAttribute('href', '/invest');
    expect(screen.getByRole('link', { name: 'My Applications' })).toHaveAttribute('href', '#investment-applications');
  });

  it('starts a new listing without leaving the current flow', () => {
    const onStartAnother = vi.fn();
    render(<MemoryRouter><SellSuccessStep onStartAnother={onStartAnother} /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: 'My Listings' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse classifieds' })).toHaveAttribute('href', '/classifieds');
    fireEvent.click(screen.getByRole('button', { name: 'Add Another' }));
    expect(onStartAnother).toHaveBeenCalledOnce();
  });

  it.each([['school', '/education/course/provider%201'], ['tutor', '/education/tutor/provider%201']])(
    'routes %s cards to their existing detail view', (provider_type, expected) => {
      const navigate = vi.fn();
      mapEducationToCatalogCard({ id: 'provider 1', name_en: 'Test provider', provider_type }, 'en', navigate).onClick?.();
      expect(navigate).toHaveBeenCalledWith(expected);
    },
  );

  it('retains property and Phuket day in the existing scoped calendar', () => {
    expect(propertyCalendarHref('property&x=1', '2027-01-01T18:00:00Z')).toEqual('/mc/calendar?property=property%26x%3D1&date=2027-01-02&show=day');
    expect(propertyCalendarHref('property', 'bad-date')).toEqual('/mc/calendar?property=property');
  });
});
