import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from '@/app/queryClient';
import { router } from '@/app/router';
import '@/styles/global.css';


const CHUNK_RELOAD_KEY = 'shanbay-spa-chunk-reload-at';
const isChunkLoadFailure = (value: unknown) => {
  const message = value instanceof Error ? value.message : String(value || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk .* failed/i.test(message);
};
const reloadOnceForChunkFailure = () => {
  const now = Date.now();
  const lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
  if (now - lastReload < 30_000) return false;
  window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  window.location.reload();
  return true;
};

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  reloadOnceForChunkFailure();
});
window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadFailure(event.reason)) reloadOnceForChunkFailure();
});
window.setTimeout(() => window.sessionStorage.removeItem(CHUNK_RELOAD_KEY), 30_000);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) window.location.reload();
  });
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/spa/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    }).then((registration) => registration.update()).catch(() => {});
  }, { once: true });
}
