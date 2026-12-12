// Generated from the reverse-engineered young-home.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface YoungHomeControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountYoungHomeController(root: HTMLElement, controllerOptions: YoungHomeControllerOptions): () => void {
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

const openButton = document.querySelector('#openYoung');
const closeButton = document.querySelector('#closeYoung');
const enterDialog = document.querySelector('#enterYoungDialog');
const disableDialog = document.querySelector('#disableYoungDialog');
const toast = document.querySelector('#youngToast');
let toastTimer = 0;

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function renderState() {
  const enabled = YoungState.enabled();
  openButton.hidden = enabled;
  closeButton.hidden = !enabled;
}

function goLock(mode) {
  location.href = `./teenager-lock.html?mode=${encodeURIComponent(mode)}`;
}

openButton.addEventListener('click', () => {
  if (YoungState.showEnterDialog()) enterDialog.hidden = false;
  else goLock('open');
});

document.querySelector('#enterYoung').addEventListener('click', () => {
  YoungState.dismissEnterDialog();
  enterDialog.hidden = true;
  goLock('open');
});

document.querySelector('#knowYoung').addEventListener('click', () => {
  YoungState.dismissEnterDialog();
  enterDialog.hidden = true;
});

closeButton.addEventListener('click', () => {
  disableDialog.hidden = false;
});

document.querySelector('#closeDisableDialog').addEventListener('click', () => {
  disableDialog.hidden = true;
});

document.querySelector('#disableYoung').addEventListener('click', () => {
  disableDialog.hidden = true;
  goLock('close');
});

window.addEventListener('pageshow', renderState);
window.addEventListener('focus', renderState);
YoungState.ready.then(renderState).catch(() => {
  void 0;
  renderState();
});
  return () => {
    environment.cleanup();
  };
}
