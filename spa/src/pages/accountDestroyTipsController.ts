// Generated from the reverse-engineered account-destroy-tips.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AccountDestroyTipsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAccountDestroyTipsController(root: HTMLElement, controllerOptions: AccountDestroyTipsControllerOptions): () => void {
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
  const reasons = ['解绑释放第三方账号', '对扇贝不满意', '其他原因，不需要扇贝账号了'];
  const reasonRoot = document.querySelector('#destroyReasons');
  const submit = document.querySelector('#destroySubmit');
  const pending = document.querySelector('#destroyPending');
  const countdownButton = document.querySelector('#destroyCountdown');
  const providerId = AccountFlow.queryParam('provider_id');
  const unionId = AccountFlow.queryParam('union_id');
  const authorizationCode = AccountFlow.queryParam('authorization_code');
  const clientId = AccountFlow.queryParam('client_id');
  const clientSecret = AccountFlow.queryParam('client_secret');
  const refreshToken = AccountFlow.queryParam('refresh_token');
  let selectedReason = '';
  let deleting = false;

  reasons.forEach((reason) => {
    const label = document.createElement('label');
    label.className = 'flex items-center';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'reason';
    input.value = reason;
    input.className = 'mr-2 accent-green-800';
    input.addEventListener('change', () => {
      selectedReason = reason;
      submit.disabled = deleting || !selectedReason;
    });
    label.append(input, document.createTextNode(reason));
    reasonRoot.appendChild(label);
  });

  function appleData() {
    if (!providerId || !unionId) return undefined;
    if (clientId && clientSecret && refreshToken) {
      return { [providerId]: { client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, union_id: unionId } };
    }
    if (authorizationCode) return { [providerId]: { authorization_code: authorizationCode, union_id: unionId } };
    return undefined;
  }

  function logoutLater() {
    setTimeout(() => { window.location.href = 'https://www.shanbay.com/accounts/logout/'; }, 10000);
  }

  submit.addEventListener('click', async () => {
    if (!selectedReason) {
      window.alert('请选择注销原因');
      return;
    }
    if (deleting) return;
    deleting = true;
    submit.textContent = '注销中...';
    submit.disabled = true;
    try {
      await AccountFlow.api('/bayuser/user', { method: 'DELETE', body: appleData() });
      pending.hidden = false;
      let countdown = 5;
      countdownButton.textContent = `知道了（${countdown}s）`;
      const timer = window.setInterval(() => {
        countdown -= 1;
        countdownButton.textContent = `知道了（${countdown}s）`;
        if (countdown <= 0) {
          window.clearInterval(timer);
          countdownButton.disabled = false;
        }
      }, 1000);
      logoutLater();
    } catch (error) {
      void 0;
      deleting = false;
      submit.textContent = '确认注销';
      submit.disabled = !selectedReason;
    }
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    try {
      const account = await AccountFlow.api('/oc/coins/user_accounts');
      document.querySelector('#destroyBalance').textContent = String(account?.balance ?? 0);
      document.querySelector('#destroyChargeBalance').textContent = String(account?.charge_balance ?? 0);
      AccountFlow.setDataSource('api');
    } catch {
      AccountFlow.setDataSource('unavailable', { reason: 'account balance' });
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
