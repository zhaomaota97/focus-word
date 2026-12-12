// Port of NetworkDetectActivity.initData/initView/startDetect/copy-feedback flow.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface NetworkToolsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

const FEEDBACK_URL = 'https://txc.qq.com/products/56728';

export function mountNetworkToolsController(root: HTMLElement, controllerOptions: NetworkToolsControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const button = document.querySelector('#startDetect');
  const feedback = document.querySelector('#networkFeedback');
  const copyButton = document.querySelector('#copyNetworkResult');
  const toast = document.querySelector('#settingsToast');
  const rows = [...document.querySelectorAll('.network-row')];
  const results = [];
  let timer = 0;

  function show(message) {
    clearTimeout(timer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    timer = setTimeout(() => toast.classList.remove('is-visible'), 1700);
  }

  async function detect(row) {
    const domain = row.querySelector('[data-android-id$="network_detect_domain"]').textContent.trim();
    const resultNode = row.querySelector('[data-android-id$="network_detect_result"]');
    resultNode.textContent = '\u68c0\u6d4b\u4e2d\u2026';
    resultNode.className = '';
    try {
      const response = await fetch(`/network-detect?domain=${encodeURIComponent(domain)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(String(response.status));
      const text = data.ok ? `\u8fde\u63a5\u6210\u529f \u00b7 ${data.elapsedMs}ms` : `\u8fde\u63a5\u5931\u8d25 \u00b7 ${data.error || data.status || ''}`;
      resultNode.textContent = text;
      resultNode.className = data.ok ? 'is-ok' : 'is-fail';
      results.push({ domain, result: text, ok: Boolean(data.ok) });
      return Boolean(data.ok);
    } catch (error) {
      const text = `\u68c0\u6d4b\u5931\u8d25 \u00b7 ${error.message}`;
      resultNode.textContent = text;
      resultNode.className = 'is-fail';
      results.push({ domain, result: text, ok: false });
      return false;
    }
  }

  function simpleResult() {
    return results.map((entry) => `${entry.domain}: ${entry.result}`).join('\n');
  }

  async function copyText(text, message = '') {
    try {
      await navigator.clipboard.writeText(text);
      if (message) void 0;
      return true;
    } catch {
      return false;
    }
  }

  button.addEventListener('click', async () => {
    if (button.disabled) return;
    results.length = 0;
    button.disabled = true;
    button.textContent = '\u68c0\u6d4b\u4e2d\u2026';
    feedback.hidden = true;
    copyButton.hidden = true;
    let okCount = 0;
    for (const row of rows) if (await detect(row)) okCount += 1;
    button.disabled = false;
    button.textContent = '\u5f00\u59cb\u68c0\u6d4b';
    copyButton.hidden = false;
    feedback.hidden = okCount === rows.length;
    void 0;
  });

  copyButton.addEventListener('click', () => {
    const payload = {
      detectResults: results,
      networkStatus: navigator.onLine ? 'CONNECTED' : 'DISCONNECTED',
    };
    void copyText(JSON.stringify(payload), '');
  });

  feedback.addEventListener('click', async () => {
    await copyText(simpleResult(), '');
    window.open(FEEDBACK_URL, '_blank', 'noopener,noreferrer');
  });

  return () => {
    clearTimeout(timer);
    environment.cleanup();
  };
}
