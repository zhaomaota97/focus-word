// Generated from the reverse-engineered cloze.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface ClozeControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountClozeController(root: HTMLElement, controllerOptions: ClozeControllerOptions): () => void {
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
  const back = document.createElement('a');
  back.className = 'cloze-back';
  back.href = './test-entry.html';
  back.setAttribute('aria-label', '\u8fd4\u56de');
  back.innerHTML = '<img src="/apk-resources/res/drawable-xxhdpi/biz_words_test_toolbar_back.webp" alt="">';
  document.body.appendChild(back);

  const generate = document.querySelector('#clozeGenerate');
  const countLabel = document.querySelector('#clozeCount');
  const listHost = document.querySelector('[data-cloze-word]')?.parentElement;
  if (!generate || !countLabel || !listHost) {
    const actions = document.createElement('div');
    actions.className = 'cloze-error-actions';
    actions.innerHTML = '<a href="./cloze.html">\u91cd\u8bd5</a><a href="./test-entry.html">\u8fd4\u56de</a>';
    document.body.appendChild(actions);
    return;
  }

  const selectedMarkup = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="25" viewBox="0 0 24 25" fill="none"><rect x="4" y="4.5" width="16" height="16" rx="4" fill="#00C389"></rect><path d="M16.1569 10.3284L10.5 15.9853L7.67157 13.1569" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  const unselectedMarkup = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="25" viewBox="0 0 24 25" fill="none"><rect x="4.5" y="5" width="15" height="15" rx="3.5" stroke="#CCCCCC"></rect></svg>';
  let rows = [];
  let loading = true;
  let toastTimer = 0;
  const toast = document.createElement('div');
  toast.className = 'cloze-toast';
  document.body.appendChild(toast);

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1700);
  }

  function selectedWords() {
    return rows.filter((row) => row.dataset.selected === '1').map((row) => row.dataset.clozeWord);
  }

  function updateCount() {
    countLabel.textContent = `\u5df2\u9009\uff1a${selectedWords().length}/10`;
    const available = !loading && rows.length > 0;
    generate.classList.toggle('is-disabled', !available);
    generate.setAttribute('aria-disabled', String(!available));
  }

  function setSelected(row, selected) {
    row.dataset.selected = selected ? '1' : '0';
    const box = row.querySelector('svg');
    if (box) box.outerHTML = selected ? selectedMarkup : unselectedMarkup;
  }

  function bindRow(row) {
    const onToggle = () => {
      const selected = row.dataset.selected === '1';
      if (!selected && selectedWords().length >= 10) {
        void 0;
        return;
      }
      setSelected(row, !selected);
      updateCount();
    };
    row.addEventListener('click', onToggle);
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onToggle();
      }
    });
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
  }

  function createRow(vocab, index) {
    const sense = vocab.senses?.[0] || {};
    const sound = vocab.sound || sense.sound || {};
    const row = document.createElement('div');
    row.className = 'flex flex-col px-[16px] pt-[8px]';
    row.dataset.clozeWord = vocab.word || '';
    row.dataset.selected = index < 10 ? '1' : '0';
    row.tabIndex = 0;
    row.innerHTML = `<div class="flex items-start"><div class="mt-[3px]">${index < 10 ? selectedMarkup : unselectedMarkup}</div><span class="ml-[8px] font-exam text-[18px] sm:text-[20px] font-bold leading-[28px] text-[#333] dark:text-[#f0f0f0]">${escapeHtml(vocab.word)}</span><span class="ml-[12px] text-[14px] sm:text-[16px] leading-[28px] text-[#666] dark:text-[#ccc]">${escapeHtml(sound.ipa_uk || sound.ipa_us)}</span></div><div class="mb-[12px] ml-[32px] mt-[8px] flex items-center"><span class="text-[10px] sm:text-[12px] font-semibold italic leading-[16px] text-[#999] dark:text-[#999]">${escapeHtml(sense.pos)}</span><span class="ml-[12px] line-clamp-1 text-[14px] sm:text-[16px] leading-[22px] text-[#333] dark:text-[#f0f0f0]">${escapeHtml(sense.definition_cn || sense.definition_en)}</span></div><div class="ml-[32px] border-b-[0.5px] border-dashed border-[#ccc] dark:border-[#666]"></div>`;
    bindRow(row);
    return row;
  }

  function decodePayload(payload) {
    if (payload?.data && window.ShanbayDecode) {
      const decoded = window.ShanbayDecode.decodeJSON(payload.data);
      if (decoded) return decoded;
    }
    return payload;
  }

  async function loadWordPage(bookId, page) {
    const payload = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/words/today_learning_items`, {
      page,
      ipp: 15,
      type_of: 'ALL',
      order: 'DESC',
      order_by: 'UNKNOWN_COUNT',
    });
    return decodePayload(payload);
  }

  async function loadWords() {
    listHost.innerHTML = '<div class="cloze-loading">\u6b63\u5728\u8bfb\u53d6\u4eca\u65e5\u5b66\u4e60\u5355\u8bcd\u2026</div>';
    const current = await ShanbayApi.get('/wordsapp/user_material_books/current');
    const book = current.materialbook || {};
    const bookId = current.materialbook_id || book.id;
    if (!bookId) throw new Error('current material book id missing');
    const first = await loadWordPage(bookId, 1);
    const total = Number(first?.total || first?.objects?.length || 0);
    const items = [...(first?.objects || [])];
    const pageCount = Math.ceil(total / 15);
    for (let page = 2; page <= pageCount; page += 1) {
      const payload = await loadWordPage(bookId, page);
      items.push(...(payload?.objects || []));
    }
    const words = items
      .map((item) => item.vocab_with_senses || item.vocabulary || item)
      .filter((vocab) => vocab?.word);
    if (!words.length) throw new Error('today learning words are empty');
    rows = words.map(createRow);
    listHost.replaceChildren(...rows);
    loading = false;
    updateCount();
    ShanbayApi.markSource('api');
  }

  async function postJSON(path, body) {
    const response = await fetch(`/shanbay-api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch {}
    if (!response.ok) throw new Error(data?.msg || data?.message || `HTTP ${response.status}`);
    return decodePayload(data);
  }

  async function generateArticle() {
    if (loading) return void 0;
    const words = selectedWords();
    if (!words.length) return void 0;
    generate.classList.add('is-loading');
    const original = generate.textContent;
    generate.textContent = '\u751f\u6210\u4e2d...';
    try {
      let result = await postJSON('/wordsutils/ai_word_fill', { words });
      const pending = (status) => status === 0 || status === 10 || status === 'PENDING' || status === 'AUDITING';
      for (let attempt = 0; attempt < 60 && pending(result?.status); attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        result = await postJSON('/wordsutils/ai_word_fill', { words });
      }
      if (!result?.content) throw new Error('\u672a\u8fd4\u56de\u751f\u6210\u5185\u5bb9');
      try { await postJSON('/wordsutils/ai_word_fill/limit', { words }); } catch {}
      sessionStorage.setItem('cloze-generated-content', result.content);
      window.location.href = './cloze-generated.html';
    } catch (error) {
      void 0;
      generate.classList.remove('is-loading');
      generate.textContent = original;
    }
  }

  generate.addEventListener('click', generateArticle);
  generate.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      generateArticle();
    }
  });

  updateCount();
  loadWords().catch((error) => {
    loading = false;
    ShanbayApi.markSource('unavailable', { reason: error.message });
    listHost.innerHTML = `<div class="cloze-loading">\u4eca\u65e5\u5355\u8bcd\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</div>`;
    updateCount();
    void 0;
  });
})();

  return () => {
    environment.cleanup();
  };
}
