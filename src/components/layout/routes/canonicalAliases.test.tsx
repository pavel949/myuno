import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { mcRoutes } from './mcRoutes';
import { propertyHubRoutes } from './propertyHubRoutes';

vi.mock('../PageTransition', () => ({ PageTransition: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('../pageRegistry', async importOriginal => {
  const Fixture = () => {
    const location = useLocation(); const navigate = useNavigate();
    return <><output aria-label="Destination">{location.pathname}{location.search}{location.hash}</output><output aria-label="Context">{JSON.stringify(location.state)}</output><button onClick={() => navigate(-1)}>Back</button></>;
  };
  return { ...await importOriginal<typeof import('../pageRegistry')>(), QuickExpense: Fixture, CommercialIndex: Fixture, LandIndex: Fixture };
});
afterEach(cleanup);
it.each([
  ['/mc/quick-expense', '/mc/expenses/quick'],
  ['/property/commercial/browse', '/property/commercial'],
  ['/property/land/browse', '/property/land'],
])('canonicalizes %s through the actual route group without losing context or creating a back loop', async (from, to) => {
  render(<MemoryRouter initialEntries={['/before', { pathname: from, search: '?tag=a&tag=b&district=rawai', hash: '#results', state: { returnTo: '/synthetic' } }]}><Routes>
    <Route path="/before" element={<p>Previous page</p>} />
    <Route path="/mc" element={<section aria-label="Workspace shell"><Outlet /></section>}>{mcRoutes}</Route>
    <Route path="/property" element={<section aria-label="Property shell"><Outlet /></section>}>{propertyHubRoutes}</Route>
  </Routes></MemoryRouter>);
  expect(await screen.findByLabelText('Destination')).toHaveTextContent(`${to}?tag=a&tag=b&district=rawai#results`);
  expect(screen.getByLabelText('Context')).toHaveTextContent('/synthetic');
  expect(screen.getByLabelText(from.startsWith('/mc') ? 'Workspace shell' : 'Property shell')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Back'));
  expect(await screen.findByText('Previous page')).toBeInTheDocument();
});
