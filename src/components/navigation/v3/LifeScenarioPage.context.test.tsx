import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, Link } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { PropsWithChildren } from 'react';
import LifeScenarioPage from './LifeScenarioPage';
const data = vi.hoisted(() => ({
  scenarios: [
    { id: 'a', code: 'leisure.first', title_en: 'First scenario' },
    { id: 'b', code: 'leisure.second', title_en: 'Second scenario' },
  ],
}));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/components/layout/AppLayout', () => ({ AppLayout: ({ children }: PropsWithChildren) => <main>{children}</main> }));
vi.mock('@/hooks/useLifeOS', () => ({
  useLifeSituations: () => ({ data: [{id: 'leisure', code: 'leisure', title_en: 'Leisure'}] }),
  useLifeScenarios: () => ({ data: data.scenarios }),
  useLifeTasks: (id: string) => ({ data: id ? [{id: id+'-task',code: id+'-code',title_en: id+' task', category: null}] : [] }),
  scenarioSlug: (code: string) => code.split('.').pop(),
}));
vi.mock('@/components/concierge/ConciergeHelpSheet', () => ({
  ConciergeHelpSheet: ({initialSubject,sourceData}: {initialSubject:string;sourceData:unknown}) => <div role="dialog">{initialSubject}<output>{JSON.stringify(sourceData)}</output></div>,
}));
describe('Life OS selected request context', () => {
  it('does not combine a retained task with another scenario after a route change', () => {
    render(<MemoryRouter initialEntries={['/discover/leisure/first']}>
      <Link to="/discover/leisure/second">Next scenario</Link>
      <Routes><Route path="/discover/:code/:scenario" element={<LifeScenarioPage />} /></Routes>
    </MemoryRouter>);
    fireEvent.click(screen.getByRole('button', {name:'Send a request'}));
    expect(screen.getByRole('dialog')).toHaveTextContent('First scenario: a task');
    fireEvent.click(screen.getByRole('link', {name:'Next scenario'}));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', {name:'Send a request'}));
    expect(screen.getByRole('dialog')).toHaveTextContent('Second scenario: b task');
    expect(screen.getByRole('dialog')).toHaveTextContent('"task_code":"b-code"');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('a-code');
  });
});
