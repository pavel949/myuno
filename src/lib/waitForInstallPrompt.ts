/** Shared prompt wait only; callers retain their own UI and fallback policy. */
export function waitForInstallPrompt(install: () => Promise<boolean>): Promise<boolean> {
  return new Promise(resolve => {
    const finish = (success: boolean) => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.clearTimeout(timer);
      resolve(success);
    };
    const handler = (event: Event) => {
      event.preventDefault();
      window.removeEventListener('beforeinstallprompt', handler);
      // Retain the existing three-second deadline, including a pending prompt.
      void install().then(finish, () => finish(false));
    };
    const timer = window.setTimeout(() => finish(false), 3000);
    window.addEventListener('beforeinstallprompt', handler);
  });
}
