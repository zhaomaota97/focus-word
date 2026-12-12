// Generated from the reverse-engineered walkman-report-error.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WalkmanReportErrorControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWalkmanReportErrorController(root: HTMLElement, controllerOptions: WalkmanReportErrorControllerOptions): () => void {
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
  const params = new URLSearchParams(location.search);
  const word = params.get('word') || '--';
  const wordNode = document.querySelector('#reportWord');
  const options = [...document.querySelectorAll('.report-option')];
  const inputs = [...document.querySelectorAll('.report-input')];
  const toast = document.querySelector('#reportToast');
  let selectedReason = '';
  let timer = 0;
  wordNode.textContent = word;

  function show(message) {
    window.clearTimeout(timer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    timer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function syncInput(container) {
    const textarea = container.querySelector('textarea');
    const counter = container.querySelector('small');
    if (textarea && counter) counter.textContent = `${textarea.value.length}/50`;
  }

  options.forEach((option) => {
    option.addEventListener('click', () => {
      selectedReason = option.dataset.reason || '';
      options.forEach((item) => item.classList.toggle('is-selected', item === option));
      inputs.forEach((container) => {
        const active = container.dataset.input === selectedReason;
        container.hidden = !active;
        if (active) {
          container.querySelector('textarea')?.focus();
          syncInput(container);
        }
      });
    });
  });

  inputs.forEach((container) => {
    const textarea = container.querySelector('textarea');
    textarea?.addEventListener('input', () => {
      if (textarea.value.length > 50) textarea.value = textarea.value.slice(0, 50);
      syncInput(container);
    });
  });

  document.querySelector('#reportSubmit').addEventListener('click', () => {
    if (!selectedReason) {
      show('\u8bf7\u9009\u62e9\u62a5\u9519\u539f\u56e0');
      return;
    }
    void 0;
  });
})();

  return () => {
    environment.cleanup();
  };
}
