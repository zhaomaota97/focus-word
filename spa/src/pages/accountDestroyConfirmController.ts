// Generated from the reverse-engineered account-destroy-confirm.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AccountDestroyConfirmControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAccountDestroyConfirmController(root: HTMLElement, controllerOptions: AccountDestroyConfirmControllerOptions): () => void {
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
  const checkbox = document.querySelector('#destroyConfirmCheckbox');
  const submit = document.querySelector('#destroyConfirmSubmit');
  const loading = document.querySelector('#destroyConfirmLoading');
  const error = document.querySelector('#destroyConfirmError');
  const content = document.querySelector('#destroyConfirmContent');
  let detail = null;

  checkbox.addEventListener('change', () => { submit.disabled = !checkbox.checked; });

  submit.addEventListener('click', () => {
    if (submit.disabled || !detail) return;
    const apple = (detail.socials || []).find((item) => ['apple', 'apple_treasure'].includes(item.provider_name));
    if (apple) {
      void 0;
      return;
    }
    AccountFlow.navigate('/settings/destroy/tips', {}, { replace: true });
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    try {
      detail = await AccountFlow.getUserDetail();
      loading.hidden = true;
      content.hidden = false;
      AccountFlow.setDataSource('api');
    } catch (requestError) {
      loading.hidden = true;
      error.hidden = false;
      AccountFlow.setDataSource('unavailable', { reason: 'account destroy confirm' });
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
