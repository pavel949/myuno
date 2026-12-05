import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { ProjectLocationPicker } from '../ProjectLocationPicker';
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/contexts/GoogleMapsContext', () => ({ useGoogleMaps: () => ({ hasKey: true, isLoaded: true, loadError: null }) }));
vi.mock('@/hooks/usePropertyProjects', () => ({ usePropertyProjects: () => ({ data: [] }) }));
vi.mock('@react-google-maps/api', () => ({ GoogleMap: ({ children }: { children: ReactNode }) => <div>{children}</div>, Marker: () => null }));
const geocode = vi.fn();
beforeEach(() => {
  geocode.mockReset().mockImplementation((_request: google.maps.GeocoderRequest, callback: (results: google.maps.GeocoderResult[], status: string) => void) => callback([
    { formatted_address: 'Synthetic search result', place_id: 'synthetic', geometry: { location: { lat: () => 7.5, lng: () => 98.25 } } } as google.maps.GeocoderResult,
  ], 'OK'));
  vi.stubGlobal('google', { maps: { Geocoder: class { geocode = geocode; } } });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('renders, searches and confirms using the real geocode hook without an effect render loop', async () => {
  const change = vi.fn();
  render(<ProjectLocationPicker value={{ lat: 7, lng: 98, address: 'Initial address' }} onChange={change} />);
  fireEvent.click(screen.getByText('Initial address'));
  const input = screen.getByPlaceholderText('Address or project name');
  fireEvent.focus(input); fireEvent.change(input, { target: { value: 'Synthetic' } });
  fireEvent.mouseDown(await screen.findByText('Synthetic search result'));
  expect(geocode).toHaveBeenCalledTimes(1);
  expect(geocode).toHaveBeenCalledWith(expect.objectContaining({ address: 'Synthetic', language: 'en', componentRestrictions: { country: 'TH' } }), expect.any(Function));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Confirm Location' }));
  expect(change).toHaveBeenCalledWith({ address: 'Synthetic search result', lat: 7.5, lng: 98.25, placeId: 'synthetic' });
});
