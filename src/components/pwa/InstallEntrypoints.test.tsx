import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DownloadAppButton } from './DownloadAppButton';
import { CompactFooter } from '@/components/layout/CompactFooter';
const state = vi.hoisted(() => ({ canInstall: false, installed: false, install: vi.fn() }));
vi.mock('@/hooks/usePWAInstall', () => ({ usePWAInstall: () => ({ canInstall: state.canInstall, isInstalled: state.installed, isIOS: false, install: state.install }) }));
vi.mock('@/hooks/usePlatformSocialLinks', () => ({ usePlatformSocialLinks: () => ({ data: {} }) }));
vi.mock('@/hooks/useBreakpoint', () => ({ useBreakpoint: () => ({ isLargeDesktop: false }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
beforeEach(() => { vi.useFakeTimers(); state.canInstall = false; state.installed = false; state.install.mockReset().mockResolvedValue(true); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
it.each(['download', 'footer'])('uses the delayed browser event through the actual %s entry', async entry => {
  render(<MemoryRouter>{entry === 'download' ? <DownloadAppButton /> : <CompactFooter />}</MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /Download app/i }));
  expect(state.install).not.toHaveBeenCalled();
  await act(async () => { window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })); });
  expect(state.install).toHaveBeenCalledTimes(1);
  if (entry === 'download') expect(screen.getByText('App Installed')).toBeInTheDocument();
});
it('keeps the download button idle after a dismissed immediately available prompt', async () => {
  state.canInstall = true; state.install.mockResolvedValue(false);
  render(<DownloadAppButton />);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Download app/i })); });
  expect(screen.getByText('Download App')).toBeInTheDocument();
  expect(screen.getByRole('button')).not.toBeDisabled();
});
it('retains the installed state without opening another prompt', () => {
  state.installed = true; render(<DownloadAppButton />);
  expect(screen.getByText('App Installed')).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull(); expect(state.install).not.toHaveBeenCalled();
});
