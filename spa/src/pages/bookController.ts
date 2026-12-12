// Generated from the reverse-engineered book.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface BookControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountBookController(root: HTMLElement, controllerOptions: BookControllerOptions): () => void {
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

const refs = {
  total: document.querySelector('#lexiconTotal'),
  list: document.querySelector('#wordList'),
  scroll: document.querySelector('#lexiconScroll'),
  toast: document.querySelector('#lexiconToast'),
  tabs: [...document.querySelectorAll('[data-tab]')],
  unknownOnly: document.querySelector('#unknownOnly'),
  todayFilter: document.querySelector('#todayFilter'),
  todayFilterLabel: document.querySelector('#todayFilterLabel'),
  todayFilterIcon: document.querySelector('#todayFilterIcon'),
  todayFilterMenu: document.querySelector('#todayFilterMenu'),
  todayFilterOptions: document.querySelector('#todayFilterOptions'),
  filter: document.querySelector('#lexiconFilter'),
  filterLabel: document.querySelector('#lexiconFilterLabel'),
  filterMenu: document.querySelector('#lexiconFilterMenu'),
  filterTabs: document.querySelector('#lexiconFilterTabs'),
  dateFilterView: document.querySelector('#dateFilterView'),
  familiarFilterView: document.querySelector('#familiarFilterView'),
  dateFilterCalendar: document.querySelector('#dateFilterCalendar'),
  familiarFilterOptions: document.querySelector('#familiarFilterOptions'),
  sort: document.querySelector('#lexiconSort'),
  sortLabel: document.querySelector('#sortLabel'),
  sortMenu: document.querySelector('#lexiconSortMenu'),
  sortOptions: document.querySelector('#lexiconSortOptions'),
  sortDirection: document.querySelector('#lexiconSortDirection'),
  sortDirectionLabel: document.querySelector('#lexiconSortDirectionLabel'),
  shelterSetting: document.querySelector('#shelterSetting'),
  shelterMenu: document.querySelector('#lexiconShelterMenu'),
  shelterItems: [...document.querySelectorAll('[data-shelter-type]')],
  exportWords: document.querySelector('#exportWords'),
};
const TAG_IDS = { new: 'com.shanbay.sentence:id/tv_new', review: 'com.shanbay.sentence:id/tv_review' };
const TAB_ENDPOINTS = {
  today: 'today_learning_items',
  studying: 'learning_items',
  unlearned: 'unlearned_items',
  simple: 'simple_learned_items',
};
const PAGE_SIZE = 20;
const WORD_TYPE_BY_TAB = { today: 0, studying: 1, unlearned: 2, simple: 3 };
const TODAY_FILTERS = [
  { value: 'ALL', label: '\u5168\u90e8' },
  { value: 'NEW', label: '\u53ea\u770b\u65b0\u8bcd' },
  { value: 'REVIEW', label: '\u53ea\u770b\u590d\u4e60\u8bcd' },
];
const SORT_FIELDS = {
  studying: [
    { value: 'UPDATED_AT', label: '\u4e0a\u6b21\u590d\u4e60\u65f6\u95f4' },
    { value: 'CREATED_AT', label: '\u9996\u6b21\u5b66\u4e60\u65f6\u95f4' },
    { value: 'FAMILIARITY', label: '\u6309\u719f\u6089\u5ea6' },
    { value: 'UNKNOWN_COUNT', label: '\u4e0d\u8ba4\u8bc6\u6b21\u6570' },
  ],
  simple: [
    { value: 'UPDATED_AT', label: '\u4e0a\u6b21\u590d\u4e60\u65f6\u95f4' },
    { value: 'CREATED_AT', label: '\u9996\u6b21\u5b66\u4e60\u65f6\u95f4' },
  ],
};
const BY_UNIT_FIELD = { value: 'BY_UNIT', label: '\u6309\u5355\u5143' };
const sortState = {
  studying: { orderBy: 'UPDATED_AT' },
  simple: { orderBy: 'UPDATED_AT' },
};
let sortOrder = 'DESC';
let data = null;
let currentBookId = '';
let currentDictionaryId = 'eeyvu';
let currentUserId = '';
let currentUnitCount = 0;
let activeTab = 'today';
let shelterType = 0;
const revealedWordIds = new Set();
let timer = 0;
let showUnknownOnly = false;
let todayType = 'ALL';
let filterView = 'date';
let filterCatalog = null;
let filterCatalogPromise = null;
let loadingTab = false;
let loadGeneration = 0;

function show(message) {
  clearTimeout(timer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  timer = setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function renderEmpty(message = '\u4eca\u65e5\u4efb\u52a1\u6682\u65e0\u53ef\u663e\u793a\u8bcd\u6761') {
  refs.list.innerHTML = `<div class="empty-state"><strong data-android-id="com.shanbay.sentence:id/tv_empty_title">${message}</strong><p data-android-id="com.shanbay.sentence:id/tv_empty_content">\u63a5\u53e3\u5df2\u6210\u529f\u8fd4\u56de\uff0c\u5f53\u524d\u6ca1\u6709\u672a\u5b8c\u6210\u4efb\u52a1\u8bcd\u3002</p></div>`;
}

function render({ preserveScroll = false } = {}) {
  if (!data) return;
  const items = data.items;
  const insertedLabels = new Set();
  refs.list.innerHTML = items.map((item) => {
    const tag = item.label && !insertedLabels.has(item.label)
      ? `<div class="word-tag ${item.label}" data-android-id="${TAG_IDS[item.label]}"><span>${item.label === 'new' ? '\u65b0\u8bcd' : '\u590d\u4e60\u8bcd'}</span></div>`
      : '';
    if (item.label) insertedLabels.add(item.label);
    const wordIdentity = item.vocabularyId || item.word;
    const hidden = shelterType !== 0 && !revealedWordIds.has(wordIdentity);
    const hideWord = hidden && shelterType === 2;
    const hideSense = hidden && shelterType === 1;
    const wordShelter = hideWord
      ? '<span class="word-shelter" data-android-id="com.shanbay.sentence:id/iv_sense_shelter"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_pic_words_shelter.webp" alt=""></span>'
      : '';
    const senseShelter = hideSense
      ? '<i class="sense-shelter" data-android-id="com.shanbay.sentence:id/iv_shelter"></i>'
      : '';
    const senseContent = `<span class="sense-content${hideSense ? ' is-hidden' : ''}" data-android-id="com.shanbay.sentence:id/sense_wrapper"><b data-android-id="com.shanbay.sentence:id/tv_pos">${item.pos}</b><span data-android-id="com.shanbay.sentence:id/tv_sense">${item.sense}</span></span>`;
    return `${tag}<article class="lexicon-word${hidden ? ' is-sheltered' : ''}" data-android-id="com.shanbay.sentence:id/word_item_view" data-word="${item.word}" data-vocabulary-id="${wordIdentity}" tabindex="0">
      <div class="word-line" data-android-id="com.shanbay.sentence:id/container_words">
        <div class="word-copy" data-android-id="com.shanbay.sentence:id/container_texts">
          <div class="word-main${hideWord ? ' is-sheltered' : ''}" data-android-id="com.shanbay.sentence:id/word_and_ipa_view"><strong data-android-id="com.shanbay.sentence:id/tv_word">${item.word}</strong><small data-android-id="com.shanbay.sentence:id/tv_ipa">${item.ipa}</small>${wordShelter}</div>
          <div class="sense-line" data-android-id="com.shanbay.sentence:id/layout_sense">${senseShelter}${senseContent}</div>
        </div>
        <button class="word-audio" type="button" data-audio="${item.audioPath || item.audioUrl || ''}" data-android-id="com.shanbay.sentence:id/iv_audio" aria-label="\u5355\u8bcd\u53d1\u97f3"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_media_icon_audio_v2.webp" alt=""></button>
      </div><i class="word-divider" data-android-id="com.shanbay.sentence:id/view_divider"></i>
    </article>`;
  }).join('');
  if (!items.length) renderEmpty();
  refs.list.querySelectorAll('.lexicon-word').forEach((row) => {
    const wordId = row.dataset.vocabularyId || row.dataset.word;
    const open = () => {
      if (shelterType !== 0 && !revealedWordIds.has(wordId)) {
        revealedWordIds.add(wordId);
        render({ preserveScroll: true });
        return;
      }
      location.href = `./search.html?q=${encodeURIComponent(row.dataset.word)}&vocab_id=${encodeURIComponent(wordId)}&from=lexicon`;
    };
    row.addEventListener('click', (event) => { if (!event.target.closest('.word-audio')) open(); });
    row.addEventListener('keydown', (event) => { if (event.key === 'Enter') open(); });
  });
  refs.list.querySelectorAll('.word-audio').forEach((button) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!button.dataset.audio) return void 0;
    new Audio(button.dataset.audio).play().catch(() => void 0);
  }));
  refs.total.textContent = `${data.total} \u8bcd`;
  if (!preserveScroll) refs.scroll.scrollTop = 0;
}

function closeSortMenu() {
  if (refs.sortMenu) refs.sortMenu.hidden = true;
}

function closeLexiconFilterMenu() {
  if (refs.filterMenu) refs.filterMenu.hidden = true;
  const icon = refs.filter?.querySelector('img');
  if (icon) icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_filter_v2.webp';
}

function renderDateFilterCalendar() {
  if (!refs.dateFilterCalendar) return;
  const groups = filterCatalog?.dates_group || filterCatalog?.datesGroup || [];
  if (!groups.length) {
    refs.dateFilterCalendar.innerHTML = '<div class="empty-state"><strong>暂无可筛选日期</strong></div>';
    return;
  }
  const weekday = ['日', '一', '二', '三', '四', '五', '六'];
  refs.dateFilterCalendar.replaceChildren(...groups.map((group) => {
    const ym = String(group.ym_date || group.ymDate || '');
    const [year, month] = ym.split('-').map(Number);
    const enabled = new Set(group.dates || []);
    const monthNode = document.createElement('section');
    monthNode.className = 'calendar-month';
    const title = document.createElement('div');
    title.className = 'calendar-month-title';
    title.textContent = year && month ? `${year}年${month}月` : ym;
    monthNode.append(title);
    const weekdays = document.createElement('div');
    weekdays.className = 'calendar-weekdays';
    weekdays.append(...weekday.map((name) => {
      const span = document.createElement('span');
      span.textContent = name;
      return span;
    }));
    monthNode.append(weekdays);
    const grid = document.createElement('div');
    grid.className = 'calendar-grid';
    const firstWeekday = year && month ? new Date(Date.UTC(year, month - 1, 1)).getUTCDay() : 0;
    const days = year && month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 0;
    for (let index = 0; index < firstWeekday; index += 1) grid.append(document.createElement('span'));
    for (let day = 1; day <= days; day += 1) {
      const iso = `${ym}-${String(day).padStart(2, '0')}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `calendar-day${enabled.has(iso) ? ' is-enabled' : ''}`;
      button.textContent = String(day);
      button.dataset.date = iso;
      button.disabled = !enabled.has(iso);
      if (enabled.has(iso)) {
        button.addEventListener('click', () => {
          const query = new URLSearchParams({ mode: 'date', tab: activeTab, date: iso });
          if (currentBookId) query.set('book', currentBookId);
          location.href = `./word-filter.html?${query}`;
        });
      }
      grid.append(button);
    }
    monthNode.append(grid);
    return monthNode;
  }));
}

function renderFamiliarFilterOptions() {
  if (!refs.familiarFilterOptions) return;
  const values = new Set((filterCatalog?.familiarity?.objects || []).map(Number));
  const numerals = ['一', '二', '三', '四', '五'];
  refs.familiarFilterOptions.replaceChildren(...[1, 2, 3, 4, 5].map((star, index) => {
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
    if (enabled) {
      button.addEventListener('click', () => {
        const query = new URLSearchParams({ mode: 'familiar', tab: 'studying', familiarity: String(star) });
        if (currentBookId) query.set('book', currentBookId);
        location.href = `./word-filter.html?${query}`;
      });
    }
    return button;
  }));
}

function renderLexiconFilterMenu() {
  if (!refs.filterMenu) return;
  if (activeTab === 'simple') filterView = 'date';
  if (refs.filterTabs) refs.filterTabs.hidden = activeTab !== 'studying';
  refs.filterTabs?.querySelectorAll('[data-filter-view]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.filterView === filterView);
  });
  if (refs.dateFilterView) refs.dateFilterView.hidden = filterView !== 'date';
  if (refs.familiarFilterView) refs.familiarFilterView.hidden = filterView !== 'familiar';
  renderDateFilterCalendar();
  renderFamiliarFilterOptions();
}

async function loadFilterCatalog() {
  if (filterCatalog) return filterCatalog;
  if (filterCatalogPromise) return filterCatalogPromise;
  await ensureCurrentBook();
  filterCatalogPromise = Promise.all([
    ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/calendar`),
    ShanbayApi.get(`/wordslearning/user_material_books/${encodeURIComponent(currentBookId)}/learning/words/learning_items/familiarity`).catch(() => ({ objects: [] })),
  ]).then(([calendar, familiarity]) => {
    filterCatalog = { ...calendar, familiarity };
    return filterCatalog;
  }).finally(() => {
    filterCatalogPromise = null;
  });
  return filterCatalogPromise;
}

async function openLexiconFilterMenu() {
  closeSortMenu();
  closeShelterMenu();
  closeTodayFilterMenu();
  if (refs.filterMenu) refs.filterMenu.hidden = false;
  const icon = refs.filter?.querySelector('img');
  if (icon) icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_filter_up.webp';
  renderLexiconFilterMenu();
  try {
    await loadFilterCatalog();
    renderLexiconFilterMenu();
  } catch (error) {
    void 0;
  }
}

function closeTodayFilterMenu() {
  if (refs.todayFilterMenu) refs.todayFilterMenu.hidden = true;
  if (refs.todayFilterIcon) refs.todayFilterIcon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_filter_down.webp';
}

function renderTodayFilter() {
  if (!refs.todayFilter) return;
  refs.todayFilter.hidden = activeTab !== 'today';
  const current = TODAY_FILTERS.find((item) => item.value === todayType) || TODAY_FILTERS[0];
  todayType = current.value;
  if (refs.todayFilterLabel) refs.todayFilterLabel.textContent = current.label;
  refs.todayFilter.setAttribute('aria-expanded', String(!refs.todayFilterMenu?.hidden));
  if (!refs.todayFilterOptions) return;
  refs.todayFilterOptions.replaceChildren(...TODAY_FILTERS.map((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'menuitemradio';
    button.dataset.todayType = item.value;
    button.textContent = item.label;
    button.classList.toggle('is-selected', item.value === todayType);
    button.setAttribute('aria-checked', String(item.value === todayType));
    button.addEventListener('click', () => {
      todayType = item.value;
      closeTodayFilterMenu();
      renderTodayFilter();
      data = null;
      loadEncryptedTab('today', 1, false);
    });
    return button;
  }));
}

function openTodayFilterMenu() {
  closeSortMenu();
  closeShelterMenu();
  renderTodayFilter();
  if (!refs.todayFilterMenu) return;
  refs.todayFilterMenu.hidden = false;
  if (refs.todayFilterIcon) refs.todayFilterIcon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_filter_up.webp';
  refs.todayFilter?.setAttribute('aria-expanded', 'true');
}

function shelterPreferenceKey() {
  return `sp_wordlist_is_sense_hide_by_shelter_type${currentUserId || ''}`;
}

function readShelterType() {
  try {
    const value = Number(localStorage.getItem(shelterPreferenceKey()));
    return value === 1 || value === 2 ? value : 0;
  } catch {
    return 0;
  }
}

function persistShelterType() {
  try {
    localStorage.setItem(shelterPreferenceKey(), String(shelterType));
  } catch {
    // Native preference persistence is best-effort in restricted WebViews.
  }
}

function renderShelterMenu() {
  refs.shelterItems.forEach((button) => {
    const selected = Number(button.dataset.shelterType) === shelterType;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-checked', String(selected));
    const image = button.querySelector('img');
    if (image) {
      image.src = selected
        ? '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_shelter_setting_selected_new.webp'
        : '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_shelter_setting_unselected.webp';
    }
  });
}

function openShelterMenu() {
  closeSortMenu();
  closeTodayFilterMenu();
  closeLexiconFilterMenu();
  renderShelterMenu();
  refs.shelterMenu.hidden = false;
}

function closeShelterMenu() {
  if (refs.shelterMenu) refs.shelterMenu.hidden = true;
}

function getSortFields(tab) {
  const fields = SORT_FIELDS[tab];
  if (!fields) return null;
  return tab === 'studying' && currentUnitCount > 1 ? [...fields, BY_UNIT_FIELD] : fields;
}

function readSortOrder() {
  if (!currentUserId) return 'DESC';
  try {
    return localStorage.getItem(`key_order_${currentUserId}`) === '0' ? 'ASC' : 'DESC';
  } catch {
    return 'DESC';
  }
}

function persistSortOrder() {
  if (!currentUserId) return;
  try {
    localStorage.setItem(`key_order_${currentUserId}`, sortOrder === 'ASC' ? '0' : '1');
  } catch {
    // Native preference persistence is best-effort in restricted WebViews.
  }
}

function renderSortControl() {
  const fields = getSortFields(activeTab);
  if (refs.sort) refs.sort.hidden = !fields;
  if (!fields) {
    closeSortMenu();
    return;
  }
  const state = sortState[activeTab];
  if (state.orderBy === BY_UNIT_FIELD.value && currentUnitCount <= 1) state.orderBy = fields[0].value;
  const current = fields.find((field) => field.value === state.orderBy) || fields[0];
  if (refs.sortLabel) refs.sortLabel.textContent = current.label;
  if (refs.sortDirectionLabel) refs.sortDirectionLabel.textContent = sortOrder === 'ASC' ? '\u6b63\u5e8f' : '\u5012\u5e8f';
  if (refs.sortDirection) {
    refs.sortDirection.hidden = current.value === BY_UNIT_FIELD.value;
    const icon = refs.sortDirection.querySelector('img');
    if (icon) icon.src = `/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_sort_${sortOrder === 'ASC' ? 'desc_up' : 'desc_down'}.webp`;
  }
  if (refs.sortOptions) {
    refs.sortOptions.replaceChildren(...fields.map((field) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.role = 'menuitem';
      button.textContent = field.label;
      button.classList.toggle('is-selected', field.value === state.orderBy);
      button.addEventListener('click', () => {
        sortState[activeTab].orderBy = field.value;
        closeSortMenu();
        renderSortControl();
        data = null;
        loadEncryptedTab(activeTab, 1, false);
      });
      return button;
    }));
  }
}

function renderTabSelection() {
  refs.tabs.forEach((button) => button.classList.toggle('is-active', button.dataset.tab === activeTab));
  if (refs.unknownOnly) refs.unknownOnly.hidden = activeTab !== 'today';
  if (refs.filter) refs.filter.hidden = activeTab !== 'studying' && activeTab !== 'simple';
  if (activeTab !== 'studying' && activeTab !== 'simple') closeLexiconFilterMenu();
  renderTodayFilter();
  renderLexiconFilterMenu();
  renderSortControl();
}

function renderTabLoading(message) {
  refs.list.innerHTML = `<div class="empty-state"><strong>${message}</strong></div>`;
}

function mapEncryptedItem(item) {
  const vocab = item?.vocab_with_senses || item || {};
  const sense = vocab?.senses?.[0] || {};
  const sound = vocab?.sound || sense.sound || {};
  const typeOf = String(item?.type_of || item?.typeOf || '').toUpperCase();
  return {
    word: vocab?.word || vocab?.content || '',
    vocabularyId: vocab?.vocabulary_id || vocab?.id || '',
    ipa: sound.ipa_us || sound.ipa_uk || '',
    pos: sense.pos || '',
    sense: sense.definition_cn || sense.definition_en || '',
    label: typeOf === 'NEW' ? 'new' : typeOf === 'REVIEW' ? 'review' : '',
    familiarity: Number(vocab?.familiarity || 0),
    unknownCount: Number(item?.unknown_count || vocab?.unknown_count || 0),
    audioPath: (sound.audio_us_urls || [])[0] || (sound.audio_uk_urls || [])[0] || sound.audio_def_cn_url || '',
    audioUrl: '',
  };
}

async function ensureCurrentBook() {
  if (currentBookId) return;
  const current = await ShanbayApi.get('/wordsapp/user_material_books/current');
  const book = current.materialbook || {};
  const bookId = current.materialbook_id || book.id;
  if (!bookId) throw new Error('\u5f53\u524d\u8bcd\u4e66\u7f3a\u5c11 materialbook_id');
  currentBookId = String(bookId);
  currentDictionaryId = book.dictionary_id || 'eeyvu';
  currentUserId = String(current.user_id || '');
  currentUnitCount = Number(book.unit_count || 0);
  shelterType = readShelterType();
  revealedWordIds.clear();
  renderShelterMenu();
  sortOrder = readSortOrder();
  renderSortControl();
}

async function loadEncryptedTab(tab, page = 1, append = false) {
  const endpoint = TAB_ENDPOINTS[tab];
  if (!endpoint) return;
  await ensureCurrentBook();
  const generation = ++loadGeneration;
  loadingTab = true;
  if (!append) {
    refs.total.textContent = '--';
    renderTabLoading('\u6b63\u5728\u8bfb\u53d6\u8bcd\u8868\u2026');
  }
  try {
    const sort = sortState[tab];
    const sortParams = !sort
      ? {}
      : sort.orderBy === BY_UNIT_FIELD.value
        ? { by_unit: 'true' }
        : { order_by: sort.orderBy, order: sortOrder };
    const payload = await ShanbayApi.get(
      `/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/words/${endpoint}`,
      {
        ...(tab === 'today' ? { type: todayType } : { lite: 'true' }),
        page,
        ipp: PAGE_SIZE,
        ...(tab === 'today' && showUnknownOnly ? { only_unknown: 'true', order_by: 'UNKNOWN_COUNT', order: 'DESC' } : {}),
        ...sortParams,
      },
    );
    if (payload?.data && !window.bays4?.d) throw new Error('\u79bb\u7ebf\u8bcd\u8868\u89e3\u5bc6\u7ec4\u4ef6\u4e0d\u53ef\u7528');
    const decoded = payload?.data ? JSON.parse(window.bays4.d(payload.data)) : payload;
    const rows = (decoded?.objects || []).map(mapEncryptedItem);
    if (generation !== loadGeneration || activeTab !== tab) return;
    const previous = append && data?.tab === tab ? data.items : [];
    const items = [...previous, ...rows];
    data = {
      tab,
      items,
      total: Number(decoded?.total || rows.length),
      page: Number(decoded?.page || page),
      pageSize: Number(decoded?.ipp || PAGE_SIZE),
      totalPages: Math.ceil(Number(decoded?.total || rows.length) / Number(decoded?.ipp || PAGE_SIZE)),
    };
    render();
    ShanbayApi.markSource('api');
    return true;
  } catch (error) {
    if (generation !== loadGeneration) return;
    data = { tab, items: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 1 };
    refs.total.textContent = '0 \u8bcd';
    refs.list.innerHTML = `<div class="empty-state"><strong>\u8bcd\u8868\u8bfb\u53d6\u5931\u8d25</strong><p>${error.message}</p></div>`;
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    void 0;
    return false;
  } finally {
    if (generation === loadGeneration) loadingTab = false;
  }
}

async function switchTab(tab) {
  if (tab === activeTab && !loadingTab) return;
  activeTab = tab;
  showUnknownOnly = false;
  closeSortMenu();
  closeShelterMenu();
  closeTodayFilterMenu();
  closeLexiconFilterMenu();
  if (refs.unknownOnly) refs.unknownOnly.textContent = '\u53ea\u770b\u4e0d\u8ba4\u8bc6';
  renderTabSelection();
  refs.scroll.scrollTop = 0;
  data = null;
  await loadEncryptedTab(tab, 1, false);
}

refs.tabs.forEach((button) => button.addEventListener('click', () => switchTab(button.dataset.tab)));
renderTabSelection();
document.querySelector('#unknownOnly').addEventListener('click', () => {
  showUnknownOnly = !showUnknownOnly;
  refs.unknownOnly.textContent = showUnknownOnly ? '\u5df2\u53ea\u663e\u793a\u4e0d\u8ba4\u8bc6' : '\u53ea\u770b\u4e0d\u8ba4\u8bc6';
  if (activeTab === 'today') loadEncryptedTab('today', 1, false);
});
refs.filter?.addEventListener('click', (event) => {
  event.stopPropagation();
  if (refs.filterMenu?.hidden) openLexiconFilterMenu();
  else closeLexiconFilterMenu();
});
refs.filterTabs?.querySelectorAll('[data-filter-view]').forEach((button) => button.addEventListener('click', () => {
  filterView = button.dataset.filterView;
  renderLexiconFilterMenu();
}));
refs.todayFilter?.addEventListener('click', (event) => {
  event.stopPropagation();
  if (refs.todayFilterMenu?.hidden) openTodayFilterMenu();
  else closeTodayFilterMenu();
});
refs.shelterSetting?.addEventListener('click', (event) => {
  event.stopPropagation();
  if (refs.shelterMenu?.hidden) openShelterMenu();
  else closeShelterMenu();
});
refs.shelterItems.forEach((button) => button.addEventListener('click', (event) => {
  event.stopPropagation();
  shelterType = Number(button.dataset.shelterType) || 0;
  persistShelterType();
  revealedWordIds.clear();
  closeShelterMenu();
  renderShelterMenu();
  render({ preserveScroll: true });
}));
refs.sort?.addEventListener('click', (event) => {
  event.stopPropagation();
  closeShelterMenu();
  closeTodayFilterMenu();
  closeLexiconFilterMenu();
  if (!getSortFields(activeTab) || !refs.sortMenu) return;
  refs.sortMenu.hidden = !refs.sortMenu.hidden;
});
refs.sortDirection?.addEventListener('click', () => {
  if (!getSortFields(activeTab) || sortState[activeTab]?.orderBy === BY_UNIT_FIELD.value) return;
  sortOrder = sortOrder === 'ASC' ? 'DESC' : 'ASC';
  persistSortOrder();
  closeSortMenu();
  renderSortControl();
  data = null;
  loadEncryptedTab(activeTab, 1, false);
});
document.addEventListener('click', (event) => {
  if (!refs.filterMenu?.hidden && !event.target.closest('#lexiconFilterMenu') && !event.target.closest('#lexiconFilter')) closeLexiconFilterMenu();
  if (!refs.todayFilterMenu?.hidden && !event.target.closest('#todayFilterMenu') && !event.target.closest('#todayFilter')) closeTodayFilterMenu();
  if (!refs.sortMenu?.hidden && !event.target.closest('#lexiconSortMenu') && !event.target.closest('#lexiconSort')) closeSortMenu();
  if (!refs.shelterMenu?.hidden && !event.target.closest('#lexiconShelterMenu') && !event.target.closest('#shelterSetting')) closeShelterMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeLexiconFilterMenu();
    closeTodayFilterMenu();
    closeSortMenu();
    closeShelterMenu();
  }
});
renderShelterMenu();
document.querySelectorAll('[data-href]').forEach((button) => button.addEventListener('click', () => { location.href = button.dataset.href; }));
refs.exportWords?.addEventListener('click', () => {
  const wordType = WORD_TYPE_BY_TAB[activeTab] ?? 0;
  location.href = `/shanbay-web/words/app/words-table?shanbay_immersive_mode=true&source=0&word_type=${wordType}`;
});
refs.scroll.addEventListener('scroll', () => {
  if (activeTab === 'today' || loadingTab || !data || data.tab !== activeTab) return;
  if (data.page >= data.totalPages) return;
  if (refs.scroll.scrollTop + refs.scroll.clientHeight < refs.scroll.scrollHeight - 80) return;
  loadEncryptedTab(activeTab, data.page + 1, true);
});

(async () => {
  ShanbayApi.markSource('loading');
  refs.total.textContent = '--';
  refs.list.innerHTML = '<div class="empty-state"><strong>\u8bcd\u8868\u8bfb\u53d6\u5931\u8d25</strong><p>\u7b49\u5f85\u5f53\u524d\u8bcd\u4e66\u63a5\u53e3\u8fd4\u56de\u3002</p></div>';
  await loadEncryptedTab('today', 1, false);
})();

  return () => {
    environment.cleanup();
  };
}
