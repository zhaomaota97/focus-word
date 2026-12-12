// Generated from the reverse-engineered test-entry.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface TestEntryControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountTestEntryController(root: HTMLElement, controllerOptions: TestEntryControllerOptions): () => void {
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

const todayTab = document.querySelector('#todayTab');
const phaseTab = document.querySelector('#phaseTab');
const todayPanel = document.querySelector('#todayPanel');
const phasePanel = document.querySelector('#phasePanel');
const toast = document.querySelector('#testToast');
let toastTimer = 0;

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function selectTab(tab) {
  const today = tab === 'today';
  todayTab.classList.toggle('is-active', today);
  phaseTab.classList.toggle('is-active', !today);
  todayPanel.hidden = !today;
  phasePanel.hidden = today;
}

todayTab.addEventListener('click', () => selectTab('today'));
phaseTab.addEventListener('click', () => selectTab('phase'));
document.querySelector('#tvMore').addEventListener('click', () => {
  const extra = document.querySelector('[data-android-id="com.shanbay.sentence:id/container_last_one"]');
  const expanded = extra.hidden;
  extra.hidden = !expanded;
  const tvMore = document.querySelector('#tvMore');
  if (tvMore?.firstChild) tvMore.firstChild.nodeValue = expanded ? '\u6536\u8D77' : '\u66F4\u591A';
});
document.querySelector('#historyTest').addEventListener('click', () => { window.location.href = './vocab-size-result.html?test_type=1'; });
document.querySelectorAll('[data-vocab-size]').forEach((button) => {
  button.addEventListener('click', () => { window.location.href = `./vocab-size.html?mode=${encodeURIComponent(button.dataset.vocabSize)}`; });
});

document.querySelectorAll('[data-cloze-entry]').forEach((button) => {
  button.addEventListener('click', () => { window.location.href = './cloze.html'; });
});
document.querySelectorAll('[data-test-mode]').forEach((button) => {
  button.addEventListener('click', () => {
    window.location.href = `./word-test.html?mode=${encodeURIComponent(button.dataset.testMode)}&scope=${encodeURIComponent(button.dataset.testScope || 'today')}`;
  });
});

  return () => {
    environment.cleanup();
  };
}
