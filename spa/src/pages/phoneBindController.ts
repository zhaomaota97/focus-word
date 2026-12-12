// Generated from the reverse-engineered phone-bind.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhoneBindControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhoneBindController(root: HTMLElement, controllerOptions: PhoneBindControllerOptions): () => void {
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
  const phoneInput = document.querySelector('#phoneInput');
  const codeInput = document.querySelector('#codeInput');
  const sendCode = document.querySelector('#sendCode');
  const submit = document.querySelector('#submitBind');
  let sending = false;
  let countdown = 0;
  let timer = 0;

  AccountFlow.setDataSource('native-contract', { page: 'phone-bind' });

  function updateButtons() {
    const phone = AccountFlow.digits(phoneInput.value);
    const code = AccountFlow.digits(codeInput.value);
    sendCode.disabled = countdown > 0 || phone.length !== 11 || sending;
    sendCode.textContent = countdown > 0 ? `${countdown}s后 重新获取` : '获取验证码';
    submit.disabled = sending || phone.length !== 11 || code.length === 0;
  }

  function startCountdown() {
    countdown = 60;
    window.clearInterval(timer);
    updateButtons();
    timer = window.setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) window.clearInterval(timer);
      updateButtons();
    }, 1000);
  }

  phoneInput.addEventListener('input', () => {
    phoneInput.value = AccountFlow.digits(phoneInput.value).slice(0, 11);
    updateButtons();
  });
  codeInput.addEventListener('input', () => {
    codeInput.value = AccountFlow.digits(codeInput.value).slice(0, 6);
    updateButtons();
  });

  sendCode.addEventListener('click', async () => {
    const phone = AccountFlow.digits(phoneInput.value);
    if (phone.length !== 11) {
      AccountFlow.showToast('请输入正确的手机号', { error: true });
      return;
    }
    if (countdown > 0 || sending) return;
    sending = true;
    updateButtons();
    try {
      await AccountFlow.api('/bayuser/sms', { method: 'POST', body: { phone_number: phone, sms_type: 1 } });
      startCountdown();
      AccountFlow.showToast('验证码已发送');
    } catch (error) {
      void 0;
    } finally {
      sending = false;
      updateButtons();
    }
  });

  submit.addEventListener('click', async () => {
    if (submit.disabled) return;
    sending = true;
    updateButtons();
    try {
      await AccountFlow.api('/bayuser/auth/phone', {
        method: 'POST',
        body: { phone_number: AccountFlow.digits(phoneInput.value), sms_code: AccountFlow.digits(codeInput.value) },
      });
      AccountFlow.showToast('手机号绑定成功');
      if (!AccountFlow.queryParam('next') && AccountFlow.queryParam('close_on_next') === 'true' && history.length > 1) history.back();
      else AccountFlow.goNext('/settings/profiles');
    } catch (error) {
      void 0;
    } finally {
      sending = false;
      updateButtons();
    }
  });

  updateButtons();
})();

  return () => {
    environment.cleanup();
  };
}
