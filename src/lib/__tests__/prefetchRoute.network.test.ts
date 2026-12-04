import { afterEach, expect, it, vi } from 'vitest';

const loaded = vi.hoisted(() => vi.fn());
vi.mock('@/pages/beauty/BeautySpaIndex', () => { loaded(); return { default: () => null }; });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('does not start speculative imports on metered, slow, offline or hidden pages, then allows a later retry', async () => {
  const connection = { saveData: true, effectiveType: '4g' };
  const navigatorState = { onLine: true, connection };
  vi.stubGlobal('navigator', navigatorState);
  const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  const { prefetchRoute } = await import('../prefetchRoute');
  prefetchRoute('/beauty');
  connection.saveData = false;
  for (const type of ['2g', 'slow-2g']) { connection.effectiveType = type; prefetchRoute('/beauty'); }
  connection.effectiveType = '4g';
  navigatorState.onLine = false; prefetchRoute('/beauty');
  navigatorState.onLine = true; visible.mockReturnValue('hidden'); prefetchRoute('/beauty');
  await vi.dynamicImportSettled();
  expect(loaded).not.toHaveBeenCalled();
  visible.mockReturnValue('visible');
  prefetchRoute('/beauty?source=synthetic');
  prefetchRoute('/beauty');
  await vi.dynamicImportSettled();
  expect(loaded).toHaveBeenCalledTimes(1);
});

it('disconnects viewport observers on detach and replacement instead of retaining old cards', async () => {
  const disconnect = vi.fn();
  const observe = vi.fn();
  vi.stubGlobal('IntersectionObserver', class { disconnect = disconnect; observe = observe; });
  const { prefetchOnVisible } = await import('../prefetchRoute');
  const ref = prefetchOnVisible('/beauty');
  ref(document.createElement('a'));
  expect(observe).toHaveBeenCalledTimes(1);
  ref(null);
  expect(disconnect).toHaveBeenCalledTimes(1);
  ref(document.createElement('a'));
  expect(observe).toHaveBeenCalledTimes(2);
  ref(null);
  expect(disconnect).toHaveBeenCalledTimes(3);
});
