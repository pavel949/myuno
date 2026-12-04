import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DeferredAuthSheet } from '../DeferredAuthSheet';
const state = vi.hoisted(() => ({ failed: true }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@sentry/react', () => ({ captureException: vi.fn() }));
vi.mock('@/components/auth/AuthSheet', () => ({ AuthSheet: ({ onSuccess }: { onSuccess: () => void }) => {
  if (state.failed) throw new Error('Synthetic deferred render failure');
  return <button onClick={onSuccess}>Synthetic sign-in</button>;
} }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it('offers retry without running a continuation, then recovers without remounting the surrounding draft', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const success = vi.fn();
  render(<><input aria-label="Draft" defaultValue="synthetic" />
    <DeferredAuthSheet open onOpenChange={vi.fn()} onSuccess={success} /></>);
  expect(await screen.findByRole('alert')).toHaveTextContent('could not load');
  expect(success).not.toHaveBeenCalled();
  state.failed = false;
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  fireEvent.click(await screen.findByText('Synthetic sign-in'));
  expect(success).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Draft')).toHaveValue('synthetic');
});
