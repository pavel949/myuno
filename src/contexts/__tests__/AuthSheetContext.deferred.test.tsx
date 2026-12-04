import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthSheetProvider, useAuthSheet } from '../AuthSheetContext';

const state = vi.hoisted(() => ({ user: null as null | { id: string }, loaded: vi.fn(), success: vi.fn(), firstSuccess: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
// Keep the real deferred boundary; only replace the downloaded auth flow's network work.
vi.mock('@/components/auth/AuthSheet', () => {
  state.loaded();
  return { AuthSheet: ({ open, intent, onSuccess }: { open: boolean; intent?: string; onSuccess: () => void }) => open
    ? <button onClick={onSuccess}>Complete {intent}</button> : null };
});
function Controls() {
  const { openAuthSheet, closeAuthSheet } = useAuthSheet();
  return <>
    <input aria-label="Unfinished enquiry" defaultValue="synthetic draft" />
    <button onClick={() => openAuthSheet({ intent: 'first', onSuccess: state.firstSuccess })}>First</button>
    <button onClick={() => openAuthSheet({ intent: 'latest', onSuccess: state.success })}>Latest</button>
    <button onClick={closeAuthSheet}>Cancel</button>
  </>;
}
afterEach(() => { cleanup(); state.user = null; vi.clearAllMocks(); });

it('does not import the closed auth flow and preserves the latest intent and surrounding draft', async () => {
  render(<AuthSheetProvider><Controls /></AuthSheetProvider>);
  expect(state.loaded).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('First'));
  fireEvent.click(screen.getByText('Latest'));
  fireEvent.click(await screen.findByText('Complete latest'));
  await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
  expect(state.firstSuccess).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Unfinished enquiry')).toHaveValue('synthetic draft');
  expect(screen.queryByText('Complete latest')).not.toBeInTheDocument();
});

it('closing while the import is pending does not reopen the sheet or run the continuation', async () => {
  render(<AuthSheetProvider><Controls /></AuthSheetProvider>);
  fireEvent.click(screen.getByText('First'));
  fireEvent.click(screen.getByText('Cancel'));
  await act(() => vi.dynamicImportSettled());
  expect(screen.queryByText('Complete first')).not.toBeInTheDocument();
  expect(state.success).not.toHaveBeenCalled();
  expect(state.firstSuccess).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Latest'));
  expect(await screen.findByText('Complete latest')).toBeInTheDocument();
});

it('signed-in callers keep the immediate continuation and do not request an auth form', () => {
  state.user = { id: 'synthetic' };
  render(<AuthSheetProvider><Controls /></AuthSheetProvider>);
  fireEvent.click(screen.getByText('First'));
  expect(state.firstSuccess).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/Complete/)).not.toBeInTheDocument();
});
