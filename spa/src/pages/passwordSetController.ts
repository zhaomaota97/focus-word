// Generated from the reverse-engineered password-set.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PasswordSetControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPasswordSetController(root: HTMLElement, controllerOptions: PasswordSetControllerOptions): () => void {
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
  const form = document.querySelector('#passwordForm');
  const password = document.querySelector('#password');
  const confirm = document.querySelector('#confirmPassword');
  const submit = document.querySelector('#submitPassword');
  const token = AccountFlow.queryParam('token');
  let saving = false;

  function update() {
    submit.disabled = saving || !token || !password.value || !confirm.value;
  }

  password.addEventListener('input', update);
  confirm.addEventListener('input', update);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (password.value !== confirm.value) {
      AccountFlow.showToast('两次输入的密码不一致', { error: true });
      return;
    }
    if (!token) {
      AccountFlow.showToast('缺少验证令牌，无法修改密码。', { error: true });
      return;
    }
    saving = true;
    submit.textContent = '处理中...';
    update();
    try {
      await AccountFlow.api('/bayuser/password', { method: 'PUT', body: { new_password: password.value, token } });
      AccountFlow.showToast('密码设置成功，请重新登录');
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await AccountFlow.api('/bayuser/logout', { method: 'POST' });
      const loginUrl = new URL('./login.html', location.href);
      loginUrl.searchParams.set('next', 'account-settings.html');
      location.href = loginUrl;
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
