import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { ProjectLocationPicker } from '../ProjectLocationPicker';
import LocationPickerMap from '@/components/transport/LocationPickerMap';
const state = vi.hoisted(() => ({ reverse: vi.fn(), search: vi.fn(), language: 'en', valid: true }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: state.language }) }));
vi.mock('@/contexts/GoogleMapsContext', () => ({ useGoogleMaps: () => ({ hasKey: true, isLoaded: true, loadError: null }) }));
vi.mock('@/contexts/LocationContext', () => ({ useLocation: () => ({ currentCity: { slug: 'phuket' }, getCityConfig: () => ({ lat: 7, lng: 98 }) }) }));
vi.mock('@/hooks/useGoogleGeocode', () => ({ useGoogleGeocode: () => ({ reverseGeocode: state.reverse, searchAddress: state.search }) }));
vi.mock('@/hooks/usePropertyProjects', () => ({ usePropertyProjects: () => ({ data: [] }) }));
vi.mock('@react-google-maps/api', () => {
  const event = () => (state.valid ? { latLng: { lat: () => 7.5, lng: () => 98.25 } } : { latLng: null }) as google.maps.MapMouseEvent;
  return {
    GoogleMap: ({ children, onClick }: { children: ReactNode; onClick: (event: google.maps.MapMouseEvent) => void }) => <div><button onClick={() => onClick(event())}>Synthetic map click</button>{children}</div>,
    Marker: ({ onDragEnd }: { onDragEnd: (event: google.maps.MapMouseEvent) => void }) => <button onClick={() => onDragEnd(event())}>Synthetic marker drag</button>,
  };
});
beforeEach(() => { state.search.mockReset().mockResolvedValue([]); state.reverse.mockReset().mockResolvedValue({ address: 'Synthetic selected address' }); state.language = 'en'; state.valid = true; });
afterEach(cleanup);
async function visit(kind: string, change: ReturnType<typeof vi.fn>) {
  if (kind === 'project') {
    render(<ProjectLocationPicker value={{ lat: 7, lng: 98, address: 'Initial address' }} onChange={change} />);
    fireEvent.click(screen.getByText('Initial address'));
    await screen.findByRole('dialog');
  } else {
    render(<LocationPickerMap isOpen onClose={vi.fn()} onLocationSelect={change} type="pickup" initialLocation={{ lat: 7, lng: 98 }} />);
    await waitFor(() => expect(state.reverse).toHaveBeenCalledWith(7, 98));
    await screen.findByText('Synthetic selected address');
  }
  state.reverse.mockClear();
}
it.each([
  { kind: 'project', action: 'Synthetic map click' },
  { kind: 'project', action: 'Synthetic marker drag' },
  { kind: 'transport', action: 'Synthetic map click' },
  { kind: 'transport', action: 'Synthetic marker drag' },
])('keeps $kind $action provisional until confirmation', async ({ kind, action }) => {
  const change = vi.fn(); await visit(kind, change);
  state.reverse.mockResolvedValue({ address: 'Synthetic updated address' });
  fireEvent.click(screen.getByRole('button', { name: action }));
  await waitFor(() => expect(state.reverse).toHaveBeenCalledWith(7.5, 98.25));
  await screen.findByText('Synthetic updated address');
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Confirm location/i }));
  expect(change).toHaveBeenCalledWith({ address: 'Synthetic updated address', lat: 7.5, lng: 98.25 });
});
it.each(['project', 'transport'])('ignores missing coordinates in both %s map events', async kind => {
  const change = vi.fn(); await visit(kind, change); state.valid = false;
  fireEvent.click(screen.getByRole('button', { name: 'Synthetic map click' }));
  fireEvent.click(screen.getByRole('button', { name: 'Synthetic marker drag' }));
  expect(state.reverse).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
});
it('keeps the project coordinate fallback when reverse geocoding has no address', async () => {
  const change = vi.fn(); await visit('project', change); state.reverse.mockResolvedValue(null);
  fireEvent.click(screen.getByRole('button', { name: 'Synthetic marker drag' }));
  await screen.findByText('7.50000, 98.25000');
  fireEvent.click(screen.getByRole('button', { name: /Confirm location/i }));
  expect(change).toHaveBeenCalledWith({ address: '7.50000, 98.25000', lat: 7.5, lng: 98.25 });
});
