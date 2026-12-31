/**
 * Registers the service worker and reloads the page as soon as a new version
 * takes control. Without this an installed PWA can keep showing an old build
 * for days, because the page stays alive in memory and the old worker serves
 * the cached HTML on launch.
 */
export function initServiceWorkerUpdates(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  const base = import.meta.env.BASE_URL || '/';
  const swUrl = `${base}sw.js`;
  const hadController = Boolean(navigator.serviceWorker.controller);

  // Fires when a newly activated worker claims this page. On the very first
  // install there was no previous worker, so reloading would be pointless.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    window.location.reload();
  });

  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register(swUrl, {
        scope: base,
        updateViaCache: 'none',
      });

      const checkForUpdate = () => {
        if (document.visibilityState !== 'visible') return;
        registration.update().catch(() => {});
      };

      document.addEventListener('visibilitychange', checkForUpdate);
      window.addEventListener('focus', checkForUpdate);
      window.setInterval(checkForUpdate, 60_000);

      // Catch updates that were published while the app was closed.
      checkForUpdate();
    } catch {
      // Offline or unsupported environment: the app still works from cache.
    }
  };

  if (document.readyState === 'complete') {
    void register();
  } else {
    window.addEventListener('load', () => void register(), { once: true });
  }
}
