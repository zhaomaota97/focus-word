// Generated from the reverse-engineered phone-verify-v2.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhoneVerifyV2ControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhoneVerifyV2Controller(root: HTMLElement, controllerOptions: PhoneVerifyV2ControllerOptions): () => void {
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
  const root = document.querySelector('#phoneVerifyV2');
  const prefix = document.querySelector('#phoneV2Prefix');
  const suffix = document.querySelector('#phoneV2Suffix');
  const next = document.querySelector('#phoneV2Next');
  const cells = [...document.querySelectorAll('.account-code-cell')];
  let phone = '';

  function values() {
    return cells.map((input) => input.value);
  }

  function update() {
    const complete = values().every(Boolean) && Boolean(phone);
    next.disabled = !complete;
    next.classList.toggle('bg-[#28BEA0]', complete);
    next.classList.toggle('text-white', complete);
    next.classList.toggle('bg-[#F0F4F7]', !complete);
    next.classList.toggle('text-[#D1D4D6]', !complete);
  }

  cells.forEach((input, index) => {
    input.addEventListener('input', () => {
      if (!/^\d?$/.test(input.value)) input.value = '';
      if (input.value && index < cells.length - 1) cells[index + 1].focus();
      update();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !input.value && index > 0) cells[index - 1].focus();
    });
  });

  next.addEventListener('click', () => {
    let record = null;
    try { record = JSON.parse(localStorage.getItem('phone_verify_error_info') || 'null'); } catch { record = null; }
    const now = Date.now();
    if (record && record.count >= 5 && now - record.firstTime < 86400000) {
      void 0;
      return;
    }
    if (`${phone.slice(0, 3)}${values().join('')}${phone.slice(7)}` !== phone) {
      const state = record && now - record.firstTime < 86400000
        ? { count: record.count + 1, firstTime: record.firstTime }
        : { count: 1, firstTime: now };
      localStorage.setItem('phone_verify_error_info', JSON.stringify(state));
      void 0;
      return;
    }
    localStorage.removeItem('phone_verify_error_info');
    AccountFlow.navigate('/settings/phone-confirm', {}, { replace: true });
  });

  (async () => {
    AccountFlow.setDataSource('loading');
    try {
      const detail = await AccountFlow.getUserDetail();
      const social = (detail?.socials || []).find((item) => item.provider_name === 'phone');
      phone = social?.info?.nickname || '';
      AccountFlow.setDataSource('api');
    } catch (error) {
      AccountFlow.setDataSource('unavailable', { reason: 'account verification v2' });
      void 0;
    }
    if (!phone) return;
    prefix.textContent = phone.slice(0, 3);
    suffix.textContent = phone.slice(7);
    root.hidden = false;
    update();
  })();
})();

  return () => {
    environment.cleanup();
  };
}
