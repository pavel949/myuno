import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { ContentCreatorMenu } from './ContentCreatorMenu';
import type { ReactNode } from 'react';

vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/components/ui/dropdown-menu', () => {
  const Container = ({ children }: { children: ReactNode }) => <div>{children}</div>;
  return { DropdownMenu: Container, DropdownMenuContent: Container, DropdownMenuTrigger: Container,
    DropdownMenuLabel: Container, DropdownMenuSeparator: () => null, DropdownMenuGroup: Container,
    DropdownMenuItem: ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <button onClick={onClick}>{children}</button> };
});
function Location() { const location = useLocation(); return <output data-testid="location">{location.pathname + location.search}</output>; }
afterEach(cleanup);

it.each([
  ['Service', '/admin/services', 'service'],
  ['Product', '/admin/catalog', 'product'],
  ['Property', '/admin/properties', 'property'],
])('keeps %s creation bound to the exact provider and content type', (label, destination, type) => {
  render(<MemoryRouter><ContentCreatorMenu providerId="synthetic/&?" providerName="Synthetic provider" /><Location /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}`) }));
  const url = new URL(screen.getByTestId('location').textContent!, 'https://example.invalid');
  expect(url.pathname).toBe(destination);
  expect(Object.fromEntries(url.searchParams)).toEqual({ provider: 'synthetic/&?', action: 'new', type });
});
