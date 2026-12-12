// Generated from the reverse-engineered word-filter.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WordFilterControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWordFilterController(root: HTMLElement, controllerOptions: WordFilterControllerOptions): () => void {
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

const params = new URLSearchParams(location.search);
const mode = params.get('mode') === 'familiar' ? 'familiar' : 'date';
const tab = params.get('tab') === 'studying' ? 'studying' : 'simple';
const refs = {
  count: document.querySelector('#wordFilterCount'),
  label: document.querySelector('#wordFilterLabel'),
  icon: document.querySelector('#wordFilterIcon'),
  control: document.querySelector('#wordFilterControl'),
  menu: document.querySelector('#wordFilterMenu'),
  menuContent: document.querySelector('#wordFilterMenuContent'),
  scroll: document.querySelector('#wordFilterScroll'),
  list: document.querySelector('#wordList'),
  toast: document.querySelector('#wordFilterToast'),
};
let bookId = params.get('book') || '';
let calendarData = null;
let familiarityData = null;
let page = 1;
let total = 0;
let totalPages = 1;
let loading = false;
let toastTimer = 0;

function show(message) {
  clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function formatDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  return match ? `${match[1]}年${match[2]}月${match[3]}日` : String(value || '');
}

function starLabel(value) {
  const labels = { 1: '一星', 2: '二星', 3: '三星', 4: '四星', 5: '五星' };
  return labels[Number(value)] || `${value}星`;
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function mapItem(item) {
  const vocab = item?.vocab_with_senses || item?.vocab || item || {};
  const sense = vocab?.senses?.[0] || {};
  const sound = vocab?.sound || sense.sound || {};
  const typeOf = String(item?.type_of || item?.typeOf || '').toUpperCase();
  return {
    word: vocab.word || vocab.content || '',
    vocabularyId: vocab.vocabulary_id || vocab.id || '',
    ipa: sound.ipa_us || sound.ipa_uk || '',
    pos: sense.pos || '',
    sense: sense.definition_cn || sense.definition_en || '',
    label: typeOf === 'NEW' ? 'new' : typeOf === 'REVIEW' ? 'review' : '',
    audio: (sound.audio_us_urls || [])[0] || (sound.audio_uk_urls || [])[0] || sense.sound?.audio_def_cn_url || '',
  };
}

function renderRows(items, append) {
  const html = items.map((item) => {
    const tag = item.label ? `<div class="word-tag ${item.label}"><span>${item.label === 'new' ? '新词' : '复习词'}</span></div>` : '';
    return `${tag}<article class="lexicon-word" data-word="${escapeHtml(item.word)}" data-vocabulary-id="${escapeHtml(item.vocabularyId)}" tabindex="0"><div class="word-line"><div class="word-copy"><div class="word-main"><strong>${escapeHtml(item.word)}</strong><small>${escapeHtml(item.ipa)}</small></div><div class="sense-line"><b>${escapeHtml(item.pos)}</b><span>${escapeHtml(item.sense)}</span></div></div><button class="word-audio" type="button" data-audio="${escapeHtml(item.audio)}" aria-label="单词发音"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_media_icon_audio_v2.webp" alt=""></button></div><i class="word-divider"></i></article>`;
  }).join('');
  if (append) refs.list.insertAdjacentHTML('beforeend', html);
  else refs.list.innerHTML = html || '<div class="empty-state"><strong>该筛选条件下暂无单词</strong></div>';
  refs.list.querySelectorAll('.lexicon-word').forEach((row) => {
    const open = () => {
      location.href = `./search.html?q=${encodeURIComponent(row.dataset.word)}&vocab_id=${encodeURIComponent(row.dataset.vocabularyId)}&from=lexicon`;
    };
    row.addEventListener('click', (event) => { if (!event.target.closest('.word-audio')) open(); });
    row.addEventListener('keydown', (event) => { if (event.key === 'Enter') open(); });
  });
  refs.list.querySelectorAll('.word-audio').forEach((button) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!button.dataset.audio) return void 0;
    new Audio(button.dataset.audio).play().catch(() => void 0);
  }));
}


function dateGroups() {
  return calendarData?.dates_group || calendarData?.datesGroup || [];
}

function renderCalendarMenu() {
  const groups = dateGroups();
  if (!groups.length) {
    refs.menuContent.innerHTML = '<div class="word-filter-loading">暂无可筛选日期</div>';
    return;
  }
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const nodes = groups.map((group) => {
    const ym = String(group.ym_date || group.ymDate || '');
    const [year, month] = ym.split('-').map(Number);
    const enabled = new Set(group.dates || []);
    const section = document.createElement('section');
    section.className = 'calendar-month';
    const title = document.createElement('div');
    title.className = 'calendar-month-title';
    title.textContent = year && month ? `${year}年${month}月` : ym;
    section.append(title);
    const week = document.createElement('div');
    week.className = 'calendar-weekdays';
    week.append(...weekdays.map((name) => { const span = document.createElement('span'); span.textContent = name; return span; }));
    section.append(week);
    const grid = document.createElement('div');
    grid.className = 'calendar-grid';
    const first = year && month ? new Date(Date.UTC(year, month - 1, 1)).getUTCDay() : 0;
    const days = year && month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 0;
    for (let index = 0; index < first; index += 1) grid.append(document.createElement('span'));
    for (let day = 1; day <= days; day += 1) {
      const iso = `${ym}-${String(day).padStart(2, '0')}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `calendar-day${enabled.has(iso) ? ' is-enabled' : ''}`;
      button.textContent = String(day);
      button.dataset.date = iso;
      button.disabled = !enabled.has(iso);
      if (enabled.has(iso)) button.addEventListener('click', () => {
        params.set('mode', 'date'); params.set('tab', tab); params.set('date', iso); params.delete('familiarity');
        location.href = `./word-filter.html?${params}`;
      });
      grid.append(button);
    }
    section.append(grid);
    return section;
  });
  refs.menuContent.replaceChildren(...nodes);
}

function renderFamiliarMenu() {
  const values = new Set((familiarityData?.objects || []).map(Number));
  const numerals = ['一', '二', '三', '四', '五'];
  refs.menuContent.replaceChildren(...[1, 2, 3, 4, 5].map((star, index) => {
    const enabled = values.has(star);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `familiar-option${enabled ? '' : ' is-disabled'}`;
    button.disabled = !enabled;
    button.dataset.star = String(star);
    const icon = document.createElement('img');
    icon.src = `/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_${['one', 'two', 'three', 'four', 'five'][index]}_star.webp`;
    icon.alt = '';
    button.append(icon, document.createTextNode(enabled ? `${numerals[index]}星` : `无${numerals[index]}星单词`));
    if (enabled) button.addEventListener('click', () => {
      params.set('mode', 'familiar'); params.set('tab', 'studying'); params.set('familiarity', String(star)); params.delete('date');
      location.href = `./word-filter.html?${params}`;
    });
    return button;
  }));
}

function renderMenu() {
  if (mode === 'familiar') renderFamiliarMenu();
  else renderCalendarMenu();
}

function renderMeta() {
  if (mode === 'familiar') {
    refs.label.textContent = starLabel(params.get('familiarity') || 1);
  } else {
    refs.label.textContent = formatDate(params.get('date') || '');
  }
  refs.count.textContent = `${total} 词`;
}

function closeMenu() {
  refs.menu.hidden = true;
  refs.icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_filter_down.webp';
}

function openMenu() {
  refs.menu.hidden = false;
  refs.icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_filter_up.webp';
  renderMenu();
}


async function ensureBook() {
  if (bookId) return;
  const current = await ShanbayApi.get('/wordsapp/user_material_books/current');
  bookId = String(current.materialbook_id || current.materialbook?.id || '');
  if (!bookId) throw new Error('当前词书缺少 materialbook_id');
}

async function loadCatalog() {
  await ensureBook();
  const [calendar, familiarity] = await Promise.all([
    ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/calendar`),
    ShanbayApi.get(`/wordslearning/user_material_books/${encodeURIComponent(bookId)}/learning/words/learning_items/familiarity`).catch(() => ({ objects: [] })),
  ]);
  calendarData = calendar;
  familiarityData = familiarity;
  if (mode === 'date' && !params.get('date')) {
    const firstGroup = dateGroups().find((group) => (group.dates || []).length);
    if (firstGroup) params.set('date', firstGroup.dates[0]);
  }
  if (mode === 'familiar' && !params.get('familiarity')) {
    const first = (familiarityData?.objects || [])[0];
    if (first !== undefined) params.set('familiarity', String(first));
  }
}

async function loadPage(nextPage, append) {
  if (loading) return;
  loading = true;
  if (!append) refs.list.innerHTML = '<div class="empty-state"><strong>正在读取词表…</strong></div>';
  try {
    await ensureBook();
    const endpoint = tab === 'simple' ? 'simple_learned_items' : 'learning_items';
    const query = { order_by: 'CREATED_AT', order: 'ASC', page: nextPage, ipp: 10 };
    if (mode === 'familiar') query.familiarity = Number(params.get('familiarity') || 1);
    else query.date = params.get('date') || '';
    const payload = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/words/${endpoint}`, query);
    if (payload?.data && !window.bays4?.d) throw new Error('离线词表解密组件不可用');
    const decoded = payload?.data ? JSON.parse(window.bays4.d(payload.data)) : payload;
    const rows = (decoded?.objects || []).map(mapItem);
    page = Number(decoded?.page || nextPage);
    total = Number(decoded?.total || rows.length);
    totalPages = Math.max(1, Math.ceil(total / Number(decoded?.ipp || 10)));
    renderRows(rows, append);
    renderMeta();
    ShanbayApi.markSource('api');
  } catch (error) {
    refs.list.innerHTML = `<div class="empty-state"><strong>词表读取失败</strong><p>${escapeHtml(error.message)}</p></div>`;
    refs.count.textContent = '0 词';
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    void 0;
  } finally {
    loading = false;
  }
}

refs.control.addEventListener('click', (event) => {
  event.stopPropagation();
  if (refs.menu.hidden) openMenu();
  else closeMenu();
});
document.addEventListener('click', (event) => {
  if (!refs.menu.hidden && !event.target.closest('#wordFilterMenu') && !event.target.closest('#wordFilterControl')) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});
refs.scroll.addEventListener('scroll', () => {
  if (loading || page >= totalPages) return;
  if (refs.scroll.scrollTop + refs.scroll.clientHeight < refs.scroll.scrollHeight - 80) return;
  loadPage(page + 1, true);
});

(async () => {
  ShanbayApi.markSource('loading');
  try {
    await ensureBook();
    await loadCatalog();
    renderMeta();
    renderMenu();
    await loadPage(1, false);
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    refs.list.innerHTML = `<div class="empty-state"><strong>筛选词表不可用</strong><p>${escapeHtml(error.message)}</p></div>`;
    void 0;
  }
})();

  return () => {
    environment.cleanup();
  };
}
