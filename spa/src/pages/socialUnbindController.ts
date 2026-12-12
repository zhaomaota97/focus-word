// Generated from the reverse-engineered social-unbind.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface SocialUnbindControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountSocialUnbindController(root: HTMLElement, controllerOptions: SocialUnbindControllerOptions): () => void {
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
  const content = document.querySelector('#unbindContent');
  const errorNode = document.querySelector('#unbindError');
  const modal = document.querySelector('#unbindModal');
  const confirmButton = document.querySelector('#confirmUnbind');
  const target = AccountFlow.queryParam('target');
  const token = AccountFlow.queryParam('token');
  let detail = null;
  let social = null;
  let unbinding = false;

  function showError(message) {
    content.hidden = true;
    errorNode.hidden = false;
    errorNode.textContent = message;
  }

  function promptText() {
    const name = AccountFlow.providerName(target);
    if (target === 'weibo') return '微博已停止新增绑定。解绑后将无法再用微博登录当前账号，也不能重新绑定。确定解绑微博吗？';
    return `该账号解绑${name}后将无法再次用${name}登录该账号，${name}可绑定在其他账号上。确定解绑${name}吗？`;
  }

  function updateConfirm() {
    confirmButton.disabled = unbinding || !social;
    confirmButton.textContent = unbinding ? '确认中...' : '解绑';
  }

  document.querySelector('#showUnbindConfirm').addEventListener('click', () => { modal.hidden = false; });
  document.querySelector('#cancelUnbind').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (event) => { if (event.target === modal) modal.hidden = true; });

  confirmButton.addEventListener('click', async () => {
    if (!social || !token || unbinding) return;
    unbinding = true;
    updateConfirm();
    try {
      await AccountFlow.api('/bayuser/bind', { method: 'DELETE', body: { provider_id: social.provider_id, token } });
      void 0;
      modal.hidden = true;
      AccountFlow.navigate('/settings/profiles', {}, { replace: true });
    } catch (requestError) {
      const message = AccountFlow.errorMessage(requestError, `解绑${AccountFlow.providerName(target)}账号失败，请稍后重试。`);
      modal.hidden = true;
      showError(message);
      void 0;
    } finally {
      unbinding = false;
      updateConfirm();
    }
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    if (!target || !token) return showError('缺少必要的参数');
    if (!['wechat', 'weibo', 'qq'].includes(target)) return showError('无效的解绑目标。');
    try {
      detail = await AccountFlow.getUserDetail();
      social = (detail?.socials || []).find((item) => item.provider_name === target);
      if (!social) return showError(`未找到绑定的${AccountFlow.providerName(target)}账号。`);
      document.querySelector('#currentAvatar').src = detail.avatar_url || '';
      document.querySelector('#currentNickname').textContent = detail.nickname || '扇贝用户';
      document.querySelector('#providerAvatar').src = social.info?.avatar_url || '';
      document.querySelector('#providerNickname').textContent = social.info?.nickname || AccountFlow.providerName(target);
      document.querySelector('#providerIcon').src = AccountFlow.providerIcon(target);
      document.querySelector('#unbindTitle').textContent = `解绑${AccountFlow.providerName(target)}`;
      document.querySelector('#unbindPrompt').textContent = promptText();
      content.hidden = false;
      updateConfirm();
      AccountFlow.setDataSource('api');
    } catch (requestError) {
      AccountFlow.setDataSource('unavailable', { reason: 'social unbind' });
      showError(AccountFlow.errorMessage(requestError, '获取用户信息失败，请稍后重试。'));
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
