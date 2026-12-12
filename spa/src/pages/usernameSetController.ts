// Generated from the reverse-engineered username-set.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface UsernameSetControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountUsernameSetController(root: HTMLElement, controllerOptions: UsernameSetControllerOptions): () => void {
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
  const form = document.querySelector('#usernameForm');
  const input = document.querySelector('#usernameInput');
  const submit = document.querySelector('#submitUsername');
  let saving = false;

  function update() {
    submit.disabled = saving || input.value.trim() === '';
  }

  input.addEventListener('input', update);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = input.value.trim();
    if (!username) {
      AccountFlow.showToast('用户名不能为空。', { error: true });
      return;
    }
    if (!/^[A-Za-z0-9\-_]+$/.test(username)) {
      AccountFlow.showToast('用户名只能包含字母、数字、下划线和连字符。', { error: true });
      return;
    }
    saving = true;
    submit.textContent = '正在保存...';
    update();
    try {
      await AccountFlow.api('/bayuser/user', { method: 'PUT', body: { username } });
      AccountFlow.goNext('/settings/profiles');
    } catch (error) {
      void 0;
      saving = false;
      submit.textContent = '完成';
      update();
    }
  });

  update();
})();

  return () => {
    environment.cleanup();
  };
}
