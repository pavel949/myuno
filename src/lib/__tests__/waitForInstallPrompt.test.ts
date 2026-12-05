import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { waitForInstallPrompt } from '../waitForInstallPrompt';
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
it.each([true, false])('returns the prompt choice %s once and clears the deadline', async accepted => {
  const install = vi.fn().mockResolvedValue(accepted);
  const pending = waitForInstallPrompt(install);
  const event = new Event('beforeinstallprompt', { cancelable: true });
  window.dispatchEvent(event);
  expect(await pending).toBe(accepted);
  expect(event.defaultPrevented).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
  window.dispatchEvent(new Event('beforeinstallprompt'));
  expect(install).toHaveBeenCalledTimes(1);
});
it('times out after the existing three-second deadline and ignores later events', async () => {
  const install = vi.fn(); const pending = waitForInstallPrompt(install);
  await vi.advanceTimersByTimeAsync(2999); expect(install).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1); expect(await pending).toBe(false);
  window.dispatchEvent(new Event('beforeinstallprompt'));
  expect(install).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
});
it('retains the deadline if the browser prompt itself has not resolved', async () => {
  let accept!: (choice: boolean) => void;
  const pending = waitForInstallPrompt(() => new Promise(resolve => { accept = resolve; }));
  window.dispatchEvent(new Event('beforeinstallprompt'));
  await vi.advanceTimersByTimeAsync(3000); expect(await pending).toBe(false);
  accept(true); await Promise.resolve(); expect(await pending).toBe(false);
});
it('cleans up on a rejected install operation', async () => {
  const pending = waitForInstallPrompt(vi.fn().mockRejectedValue(new Error('Synthetic prompt failure')));
  window.dispatchEvent(new Event('beforeinstallprompt'));
  expect(await pending).toBe(false); expect(vi.getTimerCount()).toBe(0);
});
