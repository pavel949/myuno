import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const rpc = vi.fn(async () => ({ data: '11111111-1111-4111-8111-111111111111', error: null }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: (...args: unknown[]) => rpc(...(args as [])) } }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'ru' }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null, isLoading: false }) }));
vi.mock('@/components/layout/AppLayout', () => ({ AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/uno/BackButton', () => ({ BackButton: () => null }));
vi.mock('@/hooks/useInsurance', () => ({
  useInsuranceProvider: () => ({ provider: { id: 'p1', name_ru: 'Страховая', name_en: 'Insurer' }, isLoading: false }),
  useInsurancePlans: () => ({ plans: [] }),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import InsuranceQuote from '../InsuranceQuote';

describe('InsuranceQuote', () => {
  it('saves the request for the staff inbox before showing the confirmation', async () => {
    render(
      <MemoryRouter initialEntries={['/insurance/p1/quote']}>
        <Routes><Route path="/insurance/:id/quote" element={<InsuranceQuote />} /></Routes>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByPlaceholderText('Ваше полное имя'), { target: { value: 'Анна' } });
    fireEvent.change(screen.getByPlaceholderText('your@email.com'), { target: { value: 'anna@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('+66 XX XXX XXXX'), { target: { value: '+66900000000' } });
    expect(screen.queryByText('Заявка сохранена')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Отправить запрос' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Заявка сохранена' })).toBeTruthy());
    expect(rpc).toHaveBeenCalledTimes(1);
    const [name, args] = rpc.mock.calls[0] as unknown as [string, { payload: Record<string, unknown> }];
    expect(name).toBe('submit_consultation_request');
    expect(args.payload).toMatchObject({ vertical_id: 'insurance', name: 'Анна', phone: '+66900000000', email: 'anna@example.com' });
    expect(args.payload.notes).toContain('Страховая');
  });
});
