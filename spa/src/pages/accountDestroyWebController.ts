// Generated from the reverse-engineered account-destroy-web.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AccountDestroyWebControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAccountDestroyWebController(root: HTMLElement, controllerOptions: AccountDestroyWebControllerOptions): () => void {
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
  const loading = document.querySelector('#destroyWebLoading');
  const content = document.querySelector('#destroyWebContent');
  const done = document.querySelector('#destroyWebDone');
  const checkbox = document.querySelector('#destroyWebCheckbox');
  const submit = document.querySelector('#destroyWebSubmit');
  const countdown = document.querySelector('#destroyWebCountdown');
  let detail = null;
  let deleting = false;

  function logout() {
    window.location.href = 'https://www.shanbay.com/accounts/logout/';
  }

  function startDoneCountdown() {
    let seconds = 10;
    const timer = window.setInterval(() => {
      seconds -= 1;
      countdown.textContent = `${seconds} 秒后自动退出登录`;
      if (seconds <= 0) {
        window.clearInterval(timer);
        logout();
      }
    }, 1000);
  }

  checkbox.addEventListener('change', () => { submit.disabled = deleting || !checkbox.checked; });
  document.querySelector('#destroyWebCancel').addEventListener('click', () => history.back());
  document.querySelector('#destroyWebLogout').addEventListener('click', logout);

  submit.addEventListener('click', async () => {
    if (submit.disabled || !detail || deleting) return;
    const apple = (detail.socials || []).find((item) => ['apple', 'apple_treasure'].includes(item.provider_name));
    if (apple) {
      void 0;
      return;
    }
    deleting = true;
    submit.textContent = '注销中...';
    submit.disabled = true;
    try {
      await AccountFlow.api('/bayuser/user', { method: 'DELETE' });
      content.hidden = true;
      done.hidden = false;
      startDoneCountdown();
    } catch (error) {
      void 0;
      deleting = false;
      submit.textContent = '下一步';
      submit.disabled = !checkbox.checked;
    }
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    try {
      detail = await AccountFlow.getUserDetail();
      loading.hidden = true;
      content.hidden = false;
      AccountFlow.setDataSource('api');
    } catch (error) {
      loading.textContent = '获取用户信息失败';
      AccountFlow.setDataSource('unavailable', { reason: 'account destroy web' });
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
