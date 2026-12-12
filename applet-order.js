(() => {
  const DEFAULT_ORDER = Object.freeze([0, 1, 2, 5, 3, 4]);
  const VALID_KEYS = new Set(DEFAULT_ORDER);
  const STORAGE_PREFIX = 'KEY_EXT_CONTENTS_V2_';
  const USER_CACHE_KEY = 'shanbay.appletOrder.userId.v1';
  const CHANGE_EVENT = 'shanbay:applet-order-changed';
  const LABELS = new Map([
    [0, '真题例句/场景例句'],
    [1, '智慧词根'],
    [2, '派生联想'],
    [3, '近义词'],
    [4, '单词笔记'],
    [5, '关联短语'],
  ]);
  const SELECTORS = new Map([
    [0, '[data-applet-key="0"]'],
    [1, '[data-applet-key="1"]'],
    [2, '[data-applet-key="2"]'],
    [3, '[data-applet-key="3"]'],
    [4, '[data-applet-key="4"]'],
    [5, '[data-applet-key="5"]'],
  ]);
  let userId = '';
  let order = [...DEFAULT_ORDER];
  let readyPromise = null;

  function normalizeOrder(value) {
    let parsed = value;
    if (typeof parsed === 'string') {
      try { parsed = JSON.parse(parsed); } catch { parsed = null; }
    }
    const next = [];
    (Array.isArray(parsed) ? parsed : []).forEach((item) => {
      const key = Number(item);
      if (VALID_KEYS.has(key) && !next.includes(key)) next.push(key);
    });
    DEFAULT_ORDER.forEach((key) => { if (!next.includes(key)) next.push(key); });
    return next;
  }

  function storageKey(id = userId) {
    return `${STORAGE_PREFIX}${id}`;
  }

  async function resolveUserId(force = false) {
    const cached = localStorage.getItem(USER_CACHE_KEY) || '';
    if (cached) {
      userId = cached;
      if (!force) return cached;
    }
    try {
      const response = await fetch('./shanbay-api/bayuser/user_detail', { cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) throw new Error(String(response.status));
      const payload = await response.json();
      const resolved = String(payload?.id || payload?.user_id || '');
      if (resolved) {
        userId = resolved;
        localStorage.setItem(USER_CACHE_KEY, resolved);
        return resolved;
      }
    } catch {}
    userId = cached;
    return cached;
  }

  function readOrder(id = userId) {
    try {
      return normalizeOrder(localStorage.getItem(storageKey(id)));
    } catch {
      return [...DEFAULT_ORDER];
    }
  }

  function updateSummaries(nextOrder = order) {
    const summary = nextOrder.slice(0, 2).map((key) => LABELS.get(key)).join('-') + '...';
    document.querySelectorAll('[data-applet-order-summary]').forEach((element) => {
      element.textContent = summary;
    });
  }

  function apply(nextOrder = order) {
    order = normalizeOrder(nextOrder);
    document.querySelectorAll('[data-applet-order-scope]').forEach((container) => {
      order.forEach((key) => {
        const element = container.querySelector(SELECTORS.get(key));
        if (element) container.append(element);
      });
    });
    updateSummaries(order);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { order: [...order], userId } }));
    return [...order];
  }

  async function ready(force = false) {
    if (readyPromise && !force) return readyPromise;
    readyPromise = (async () => {
      await resolveUserId(force);
      return apply(readOrder());
    })().finally(() => { readyPromise = null; });
    return readyPromise;
  }

  function save(nextOrder) {
    order = normalizeOrder(nextOrder);
    localStorage.setItem(storageKey(), JSON.stringify(order));
    return apply(order);
  }

  function reset() {
    return save(DEFAULT_ORDER);
  }

  window.ShanbayAppletOrder = Object.freeze({
    DEFAULT_ORDER: [...DEFAULT_ORDER],
    LABELS,
    normalizeOrder,
    storageKey,
    readOrder,
    ready,
    apply,
    save,
    reset,
    current: () => [...order],
    userId: () => userId,
  });

  document.addEventListener('DOMContentLoaded', () => { void ready(); });
  if (document.readyState !== 'loading') void ready();
})();
