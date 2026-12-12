// Generated from the reverse-engineered social-unbind-error.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface SocialUnbindErrorControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountSocialUnbindErrorController(root: HTMLElement, controllerOptions: SocialUnbindErrorControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
  const history = environment.history;
  const navigator = globalThis.navigator;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbayDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });
  window.ShanbayApi = ShanbayApi;

(() => {
  const keep = document.querySelector('#keepAccount');
  const discard = document.querySelector('#discardAccount');
  const keepPanel = document.querySelector('#keepPanel');
  const discardPanel = document.querySelector('#discardPanel');
  const keepArrow = document.querySelector('#keepArrow');
  const discardArrow = document.querySelector('#discardArrow');

  keep.addEventListener('click', () => {
    keepPanel.hidden = !keepPanel.hidden;
    keepArrow.classList.toggle('is-collapsed', keepPanel.hidden);
  });
  discard.addEventListener('click', () => {
    discardPanel.hidden = !discardPanel.hidden;
    discardArrow.classList.toggle('is-collapsed', discardPanel.hidden);
  });
  document.querySelector('#bindAndContinue').addEventListener('click', () => {
    AccountFlow.navigate('/settings/phone-bind', { next: '/settings/profiles' }, { replace: true });
  });
  document.querySelector('#goDestroy').addEventListener('click', () => {
    AccountFlow.navigate('/settings/destroy/confirm', {}, { replace: true });
  });
})();

  return () => {
    environment.cleanup();
  };
}
