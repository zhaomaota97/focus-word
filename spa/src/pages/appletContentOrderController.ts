// Generated from the reverse-engineered applet-content-order.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AppletContentOrderControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAppletContentOrderController(root: HTMLElement, controllerOptions: AppletContentOrderControllerOptions): () => void {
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
  const list = document.querySelector('#appletOrderList');
  const resetButton = document.querySelector('#appletOrderReset');
  const toast = document.querySelector('#appletOrderToast');
  const labels = window.ShanbayAppletOrder.LABELS;
  const STATUS_CODES = new Map([[1, 'roots'], [2, 'affixes'], [3, 'synonym'], [5, 'phrase']]);
  let order = [...window.ShanbayAppletOrder.DEFAULT_ORDER];
  let statusByKey = new Map();
  let dragKey = null;
  let timer = 0;

  function statusText() {
    return '';
  }

  function showToast(message) {
    clearTimeout(timer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    timer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function updateStatusTags() {
    list.querySelectorAll('.applet-order-row').forEach((row) => {
      const key = Number(row.dataset.key);
      const tag = row.querySelector('.applet-order-status');
      const text = STATUS_CODES.has(key) ? statusText(statusByKey.get(key)) : '';
      tag.textContent = text;
      tag.hidden = !text;
    });
  }

  function render(nextOrder = order) {
    order = window.ShanbayAppletOrder.normalizeOrder(nextOrder);
    list.replaceChildren(...order.map((key) => {
      const row = document.createElement('li');
      row.className = 'applet-order-row';
      row.dataset.key = String(key);
      const name = document.createElement('span');
      name.className = 'applet-order-name';
      name.textContent = labels.get(key);
      const tag = document.createElement('span');
      tag.className = 'applet-order-status';
      tag.setAttribute('aria-live', 'polite');
      tag.hidden = true;
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'applet-order-handle';
      handle.setAttribute('aria-label', '长按可拖动');
      handle.dataset.dragKey = String(key);
      const image = document.createElement('img');
      image.src = '/apk-resources/res/drawable-xxhdpi/biz_words_icon_applet_cotent_order.webp';
      image.alt = '';
      handle.append(image);
      row.append(name, tag, handle);
      return row;
    }));
    updateStatusTags();
  }

  function currentDomOrder() {
    return [...list.querySelectorAll('.applet-order-row')].map((row) => Number(row.dataset.key));
  }

  function moveRow(target, after) {
    if (!dragKey || !target || Number(target.dataset.key) === dragKey) return;
    const source = list.querySelector(`[data-key="${dragKey}"]`);
    if (!source) return;
    list.insertBefore(source, after ? target.nextSibling : target);
    order = currentDomOrder();
    window.ShanbayAppletOrder.save(order);
    list.querySelectorAll('.applet-order-row').forEach((row) => row.classList.remove('is-over'));
    target.classList.add('is-over');
  }

  function finishDrag() {
    if (dragKey === null) return;
    order = currentDomOrder();
    list.querySelectorAll('.applet-order-row').forEach((row) => row.classList.remove('is-dragging', 'is-over'));
    dragKey = null;
    void 0;
  }

  list.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('.applet-order-handle');
    if (!handle) return;
    dragKey = Number(handle.dataset.dragKey);
    handle.setPointerCapture(event.pointerId);
    handle.closest('.applet-order-row').classList.add('is-dragging');
    event.preventDefault();
  });
  list.addEventListener('pointermove', (event) => {
    if (dragKey === null) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.applet-order-row');
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    moveRow(target, event.clientY > bounds.top + bounds.height / 2);
  });
  list.addEventListener('pointerup', finishDrag);
  list.addEventListener('pointercancel', finishDrag);

  resetButton.addEventListener('click', () => {
    order = window.ShanbayAppletOrder.reset();
    render(order);
    void 0;
  });

  async function loadStatuses() {
    updateStatusTags();
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== window.ShanbayAppletOrder.storageKey()) return;
    order = window.ShanbayAppletOrder.readOrder();
    render(order);
  });

  void window.ShanbayAppletOrder.ready().then((nextOrder) => {
    order = nextOrder;
    render(order);
    void loadStatuses();
  });
})();

  return () => {
    environment.cleanup();
  };
}
