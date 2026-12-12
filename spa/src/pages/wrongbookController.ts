// Generated from the reverse-engineered wrongbook.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WrongbookControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWrongbookController(root: HTMLElement, controllerOptions: WrongbookControllerOptions): () => void {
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
  const numberPattern = /^(?:\d+|--)\u8bcd$/;
  let toastTimer = 0;

  function showToast(message) {
    let toast = document.querySelector('#wrongbookToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'wrongbookToast';
      toast.className = 'wrongbook-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function dateKey(value) {
    if (!value) return '--';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '--';
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${map.year}-${map.month}-${map.day}`;
  }

  function updateCount(total) {
    document.querySelectorAll('div,span').forEach((node) => {
      if (node.children.length === 0 && numberPattern.test(String(node.textContent || '').trim())) {
        node.textContent = `${total}\u8bcd`;
      }
    });
  }

  function makeWordRow(item) {
    const row = document.createElement('div');
    row.className = 'mvocab-group-item border-b border-dashed border-monochrome-c pb-4 dark:border-monochrome-6';
    const card = document.createElement('div');
    card.className = 'mvocab-card';
    const line = document.createElement('div');
    line.className = 'mb-2 flex items-center';
    const word = document.createElement('div');
    word.className = 'mr-3 text-lg font-semibold text-monochrome-3 dark:text-[#f0f0f0]';
    word.textContent = item.word || '--';
    const ipa = document.createElement('div');
    ipa.className = 'text-sm font-light text-monochrome-6 dark:text-monochrome-c';
    const sound = item.sound || {};
    ipa.textContent = sound.ipa_us || sound.ipa_uk || '';
    const wrong = document.createElement('div');
    const wrongCount = Number(item.wrong_count || 0);
    wrong.className = `wcount ml-auto rounded px-[6px] text-center text-xs font-normal leading-[18px] ${wrongCount > 1 ? 'block' : 'hidden'}`;
    wrong.textContent = `\u9519${wrongCount}\u6b21`;
    line.append(word, ipa, wrong);
    const shelter = document.createElement('div');
    shelter.className = 'scene-shelter';
    card.append(line, shelter);
    row.append(card);
    return row;
  }

  function makeGroup(date, items) {
    const section = document.createElement('div');
    section.className = 'mvocab-section';
    const header = document.createElement('div');
    header.className = 'mvocab-group sticky inset-x-0 top-0 flex h-10 items-center bg-neutral-f pl-4 pr-3 dark:bg-[#1e1e1e] dark:text-monochrome-9';
    const label = document.createElement('div');
    label.className = 'text-[14px] font-normal text-monochrome-6';
    label.textContent = date;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ml-auto flex h-full flex-1 items-center justify-end';
    const icon = document.createElement('i');
    icon.className = 'group-folder h-6 w-6 bg-cover transition-all rotate-180';
    toggle.append(icon);
    header.append(label, toggle);
    const body = document.createElement('div');
    body.className = 'mvocab-group-body';
    body.append(...items.map(makeWordRow));
    toggle.addEventListener('click', () => {
      body.hidden = !body.hidden;
      icon.classList.toggle('rotate-180', !body.hidden);
    });
    section.append(header, body);
    return section;
  }

  function render(items, total) {
    const sectionHost = document.querySelector('.mvocab-section');
    if (!sectionHost) return;
    const parent = sectionHost.parentElement;
    const groups = new Map();
    items.forEach((item) => {
      const key = dateKey(item.updated_at || item.created_at);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    });
    const nodes = [...groups.entries()]
      .sort(([a], [b]) => String(b).localeCompare(String(a)))
      .map(([date, rows]) => makeGroup(date, rows));
    if (!nodes.length) {
      const empty = document.createElement('div');
      empty.className = 'mvocab-empty';
      empty.textContent = '\u6682\u65e0\u9519\u8bcd';
      nodes.push(empty);
    }
    const spacers = document.createElement('div');
    spacers.className = 'h-20';
    const spacer8 = document.createElement('div');
    spacer8.className = 'h-8';
    const spacer48 = document.createElement('div');
    spacer48.className = 'h-48';
    nodes.push(spacers, spacer8, spacer48);
    parent.replaceChildren(...nodes);
    updateCount(total);
  }

  async function loadRows() {
    const first = await ShanbayApi.get('/wordsapp/vocab_test/vocab_test_logs', { ipp: 50, page: 1 });
    const total = Number(first?.total || first?.objects?.length || 0);
    const rows = [...(first?.objects || [])];
    const pageCount = Math.ceil(total / 50);
    for (let page = 2; page <= pageCount; page += 1) {
      const payload = await ShanbayApi.get('/wordsapp/vocab_test/vocab_test_logs', { ipp: 50, page });
      rows.push(...(payload?.objects || []));
    }
    return { rows, total };
  }

  async function boot() {
    ShanbayApi.markSource('loading');
    updateCount('--');
    try {
      const { rows, total } = await loadRows();
      render(rows, total);
      ShanbayApi.markSource('api');
    } catch (error) {
      ShanbayApi.markSource('unavailable', { reason: error.message });
      updateCount(0);
      const host = document.querySelector('.mvocab-section');
      if (host) {
        host.innerHTML = `<div class="mvocab-empty">\u9519\u8bcd\u672c\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</div>`;
      }
      void 0;
    }
  }

  document.querySelector('.page-close')?.addEventListener('click', () => { location.href = './index.html'; });
  boot();
})();

  return () => {
    environment.cleanup();
  };
}
