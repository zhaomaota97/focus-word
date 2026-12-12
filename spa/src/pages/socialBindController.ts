// Generated from the reverse-engineered social-bind.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface SocialBindControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountSocialBindController(root: HTMLElement, controllerOptions: SocialBindControllerOptions): () => void {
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
  const loading = document.querySelector('#socialLoading');
  const success = document.querySelector('#socialSuccess');
  const error = document.querySelector('#socialError');
  const bound = document.querySelector('#socialBound');
  const deactivating = document.querySelector('#socialDeactivating');

  function finishNext() {
    const next = AccountFlow.queryParam('next');
    if (!next) return;
    const delay = Number(AccountFlow.queryParam('delay') || 2000);
    setTimeout(() => { location.href = next; }, Number.isFinite(delay) ? delay : 2000);
  }

  function showError(message) {
    loading.hidden = true;
    success.hidden = true;
    bound.hidden = true;
    deactivating.hidden = true;
    error.hidden = false;
    error.textContent = message;
  }

  function showBound(user, kind) {
    loading.hidden = true;
    success.hidden = true;
    error.hidden = true;
    bound.hidden = kind !== 'bound';
    deactivating.hidden = kind !== 'deactivating';
    document.querySelector('#boundAvatar').src = user?.avatar_url || '';
    document.querySelector('#boundNickname').textContent = user?.nickname || '';
    document.querySelector('#boundId').textContent = user?.id || '';
    document.querySelector('#boundDays').textContent = String(user?.checkin_days || 0);
  }

  document.querySelector('#deactivatingBack').addEventListener('click', () => {
    if (history.length > 1) history.back();
    else location.href = './account-settings.html';
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    const type = AccountFlow.queryParam('type');
    const oauthCode = AccountFlow.queryParam('oauth_code');
    const appName = AccountFlow.queryParam('app_name');
    try {
      if (type === 'weibo') {
        showError('微博账号已停止新增绑定');
        return;
      }
      if (!oauthCode || !type || !appName) throw new Error('缺少必要参数');
      if (!['wechat', 'qq'].includes(type)) throw new Error('不支持的社交账号类型');
      if (type === 'wechat') {
        await AccountFlow.api('/bayuser/auth/wechat/callback', { method: 'POST', body: { app_name: appName, oauth_code: oauthCode, is_shanbay_app: 0 } });
      } else {
        await AccountFlow.api('/bayuser/auth/qq/callback', { method: 'POST', body: { app_name: appName, oauth_code: oauthCode, is_shanbay_app: 1 } });
      }
      loading.hidden = true;
      success.hidden = false;
      AccountFlow.setDataSource('api');
      finishNext();
    } catch (requestError) {
      const message = requestError?.payload?.msg || '';
      const providerId = requestError?.payload?.errors?.provider_user_id;
      if (requestError?.status === 403 && providerId && (message === '该手机已经绑定其他扇贝账号' || message === '已经被其他扇贝账号绑定')) {
        try {
          const user = await AccountFlow.api('/bayuser/user', { params: { user_id: providerId } });
          showBound(user, user?.is_deactivating ? 'deactivating' : 'bound');
          AccountFlow.setDataSource('api');
          return;
        } catch {
          throw new Error('获取已绑定账号信息失败');
        }
      }
      AccountFlow.setDataSource('unavailable', { reason: 'social bind' });
      showError(AccountFlow.errorMessage(requestError, '绑定失败，请重试'));
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
