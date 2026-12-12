// Generated from the reverse-engineered phone-verify.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhoneVerifyControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhoneVerifyController(root: HTMLElement, controllerOptions: PhoneVerifyControllerOptions): () => void {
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
  const loading = document.querySelector('#phoneVerifyLoading');
  const unbound = document.querySelector('#phoneVerifyUnbound');
  const form = document.querySelector('#phoneVerifyForm');
  const masked = document.querySelector('#verifyPhoneMasked');
  const code = document.querySelector('#verifyCode');
  const send = document.querySelector('#sendVerifyCode');
  const submit = document.querySelector('#submitVerify');
  let phone = '';
  let sending = false;
  let countdown = 0;
  let timer = 0;

  function update() {
    const value = AccountFlow.digits(code.value);
    send.disabled = countdown > 0 || sending || !phone;
    send.textContent = countdown > 0 ? `${countdown}s` : '获取验证码';
    submit.disabled = sending || !phone || !value;
  }

  function startCountdown() {
    countdown = 60;
    window.clearInterval(timer);
    update();
    timer = window.setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) window.clearInterval(timer);
      update();
    }, 1000);
  }

  code.addEventListener('input', () => {
    code.value = AccountFlow.digits(code.value).slice(0, 6);
    update();
  });

  send.addEventListener('click', async () => {
    if (!phone || countdown > 0 || sending) return;
    sending = true;
    update();
    try {
      await AccountFlow.api('/bayuser/sms', { method: 'POST', body: { phone_number: phone, sms_type: 0 } });
      startCountdown();
      AccountFlow.showToast('验证码已发送');
    } catch (error) {
      void 0;
    } finally {
      sending = false;
      update();
    }
  });

  submit.addEventListener('click', async () => {
    if (submit.disabled) return;
    sending = true;
    update();
    try {
      const result = await AccountFlow.api('/bayuser/sms', { params: { phone_number: phone, sms_code: AccountFlow.digits(code.value) } });
      AccountFlow.showToast('手机号验证成功');
      const token = result?.token ? `?token=${encodeURIComponent(result.token)}` : '';
      const target = AccountFlow.queryParam('target');
      if (target === 'phone') AccountFlow.navigate('/settings/phone-change', {}, { replace: true });
      else if (target === 'password') AccountFlow.navigate(`/settings/password-set${token}`, {}, { replace: true });
      else if (target === 'username') AccountFlow.navigate(`/settings/username-set${token}`, {}, { replace: true });
      else if (['wechat', 'qq', 'weibo'].includes(target)) AccountFlow.navigate('/settings/social-unbind', { target, token: result?.token || '' }, { replace: true });
      else AccountFlow.navigate('/settings/profiles', {}, { replace: true });
    } catch (error) {
      void 0;
    } finally {
      sending = false;
      update();
    }
  });

  document.querySelector('#bindFirst').addEventListener('click', () => AccountFlow.navigate('/settings/phone-bind', {}, { replace: true }));

  (async () => {
    AccountFlow.setDataSource('loading');
    try {
      const detail = await AccountFlow.getUserDetail();
      const social = (detail?.socials || []).find((item) => item.provider_name === 'phone');
      phone = social?.info?.nickname || '';
      AccountFlow.setDataSource('api');
    } catch (error) {
      AccountFlow.setDataSource('unavailable', { reason: 'account verification' });
      void 0;
      phone = '';
    }
    loading.hidden = true;
    if (!phone) {
      unbound.hidden = false;
      return;
    }
    masked.textContent = AccountFlow.maskPhone(phone);
    form.hidden = false;
    update();
  })();
})();

  return () => {
    environment.cleanup();
  };
}
