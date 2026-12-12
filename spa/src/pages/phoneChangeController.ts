// Generated from the reverse-engineered phone-change.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhoneChangeControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhoneChangeController(root: HTMLElement, controllerOptions: PhoneChangeControllerOptions): () => void {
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
  const phoneInput = document.querySelector('#newPhone');
  const codeInput = document.querySelector('#newPhoneCode');
  const send = document.querySelector('#sendNewPhoneCode');
  const submit = document.querySelector('#submitNewPhone');
  let sending = false;
  let countdown = 0;
  let timer = 0;

  AccountFlow.setDataSource('native-contract', { page: 'phone-change' });

  function update() {
    const phone = AccountFlow.digits(phoneInput.value);
    const code = AccountFlow.digits(codeInput.value);
    send.disabled = countdown > 0 || phone.length !== 11 || sending;
    send.textContent = countdown > 0 ? `${countdown}s后 重新获取` : '获取验证码';
    submit.disabled = sending || phone.length !== 11 || !code;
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

  phoneInput.addEventListener('input', () => {
    phoneInput.value = AccountFlow.digits(phoneInput.value).slice(0, 11);
    update();
  });
  codeInput.addEventListener('input', () => {
    codeInput.value = AccountFlow.digits(codeInput.value).slice(0, 6);
    update();
  });

  send.addEventListener('click', async () => {
    const phone = AccountFlow.digits(phoneInput.value);
    if (phone.length !== 11) {
      AccountFlow.showToast('请输入正确的手机号', { error: true });
      return;
    }
    if (countdown > 0 || sending) return;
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
      const phone = AccountFlow.digits(phoneInput.value);
      const verified = await AccountFlow.api('/bayuser/sms', { params: { phone_number: phone, sms_code: AccountFlow.digits(codeInput.value) } });
      await AccountFlow.api('/bayuser/change_phone', { method: 'PUT', body: { new_phone_number: phone, token: verified?.token } });
      AccountFlow.showToast('手机号更换成功');
      AccountFlow.goNext('/settings/profiles');
    } catch (error) {
      void 0;
    } finally {
      sending = false;
      update();
    }
  });

  update();
})();

  return () => {
    environment.cleanup();
  };
}
