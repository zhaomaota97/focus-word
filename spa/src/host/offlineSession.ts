export function cacheCurrentSessionForOffline(): void {
  if (!('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage({ type: 'CACHE_SESSION' }))
    .catch(() => undefined);
}
