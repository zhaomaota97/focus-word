// Generated from the reverse-engineered notebook.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface NotebookControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountNotebookController(root: HTMLElement, controllerOptions: NotebookControllerOptions): () => void {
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

const TABS = {
  today: { countLabel: '\u5168\u90e8', empty: null },
  studying: {
    countLabel: '\u7b5b\u9009',
    empty: {
      title: '\u6ca1\u6709\u6b63\u5728\u5b66\u7684\u5355\u8bcd\u54e6',
      content: '\u76ee\u524d\u8fd8\u6ca1\u6709\u5df2\u5b66\u4e60\u7684\u5355\u8bcd\uff0c\u6216\u6240\u6709\u5355\u8bcd\u90fd\u5df2\u6807\u8bb0\u4e3a\u7b80\u5355\u8bcd~',
    },
  },
  unlearned: { countLabel: '\u65f6\u95f4\u5012\u5e8f', empty: null },
  simple: {
    countLabel: '\u65f6\u95f4\u5012\u5e8f',
    empty: {
      title: '\u8fd8\u6ca1\u6709\u6dfb\u52a0\u7b80\u5355\u8bcd\u54e6',
      content: '\u53ef\u4ee5\u5c06\u4f60\u89c9\u5f97\u7b80\u5355\u7684\u5355\u8bcd\u6807\u8bb0\u4e3a\u201c\u592a\u7b80\u5355\u201d\uff0c\n\u5c31\u65e0\u9700\u53cd\u590d\u590d\u4e60\u4e86\u54e6~',
    },
  },
};
const WORD_TYPE_BY_TAB = { today: 0, studying: 1, unlearned: 2, simple: 3 };
const PAGE_SIZE = 10;
const TAB_ENDPOINTS = {
  today: '/wordscollection/learning/words/today_learning_items',
  studying: '/wordscollection/learning/words/learning_items',
  unlearned: '/wordscollection/learning/words/unlearned_items',
  simple: '/wordscollection/learning/words/simple_learned_items',
};
const TODAY_FILTER_OPTIONS = [
  { value: 'ALL', label: '\u5168\u90e8' },
  { value: 'NEW', label: '\u53ea\u770b\u4eca\u65e5\u6dfb\u52a0' },
  { value: 'REVIEW', label: '\u53ea\u770b\u590d\u4e60\u8bcd' },
];
const STUDYING_SORT_OPTIONS = [
  { label: '\u6309\u9996\u6b21\u6dfb\u52a0\u65f6\u95f4\u5012\u5e8f', controlLabel: '\u65f6\u95f4\u5012\u5e8f', orderBy: 'CREATED_AT', order: 'DESC' },
  { label: '\u6309\u9996\u6b21\u6dfb\u52a0\u65f6\u95f4\u987a\u5e8f', controlLabel: '\u65f6\u95f4\u6b63\u5e8f', orderBy: 'CREATED_AT', order: 'ASC' },
  { label: '\u719f\u6089\u7a0b\u5ea6\u7531\u4f4e\u5230\u9ad8', controlLabel: '\u719f\u6089\u5ea6\u6b63\u5e8f', orderBy: 'FAMILIARITY', order: 'ASC' },
  { label: '\u719f\u6089\u7a0b\u5ea6\u7531\u9ad8\u5230\u4f4e', controlLabel: '\u719f\u6089\u5ea6\u5012\u5e8f', orderBy: 'FAMILIARITY', order: 'DESC' },
];
const SIMPLE_SORT_OPTIONS = [
  { label: '\u6309\u9996\u6b21\u6dfb\u52a0\u65f6\u95f4\u5012\u5e8f', controlLabel: '\u65f6\u95f4\u5012\u5e8f', orderBy: 'CREATED_AT', order: 'DESC' },
  { label: '\u6309\u9996\u6b21\u6dfb\u52a0\u65f6\u95f4\u987a\u5e8f', controlLabel: '\u65f6\u95f4\u6b63\u5e8f', orderBy: 'CREATED_AT', order: 'ASC' },
];
const SHELTER_KEY_PREFIX = 'sp_wordlist_is_sense_hide_by_shelter_type';
const SHELTER_SELECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_shelter_setting_selected_new.webp';
const SHELTER_UNSELECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_shelter_setting_unselected.webp';
const CHECKED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_checkbox_checked.webp';
const UNCHECKED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_checkbox_unchecked.webp';
const refs = {
  app: document.querySelector('.notebook-app'),
  tabs: [...document.querySelectorAll('[data-tab]')],
  total: document.querySelector('#notebookTotal'),
  sort: document.querySelector('#sortLabel'),
  sortButton: document.querySelector('#notebookSort'),
  sortMenu: document.querySelector('#notebookSortMenu'),
  filterButton: document.querySelector('#notebookFilter'),
  filterMenu: document.querySelector('#notebookFilterMenu'),
  filterContent: document.querySelector('#notebookFilterContent'),
  filterTabs: [...document.querySelectorAll('[data-filter-mode]')],
  list: document.querySelector('#wordList'),
  scroll: document.querySelector('#wordScroll'),
  toast: document.querySelector('#notebookToast'),
  menu: document.querySelector('#favoriteActionMenu'),
  menuBackdrop: document.querySelector('#favoriteMenuBackdrop'),
  management: document.querySelector('#favoriteManagementActions'),
  manageRemove: document.querySelector('#favoriteManageRemove'),
  manageCancel: document.querySelector('#favoriteManageCancel'),
  dialogOverlay: document.querySelector('#favoriteConfirmOverlay'),
  dialogTitle: document.querySelector('#favoriteConfirmTitle'),
  dialogBody: document.querySelector('#favoriteConfirmBody'),
  dialogCancel: document.querySelector('#favoriteConfirmCancel'),
  dialogSubmit: document.querySelector('#favoriteConfirmSubmit'),
  countOverlay: document.querySelector('#learningCountOverlay'),
  countPicker: document.querySelector('#learningCountPicker'),
  countConfirm: document.querySelector('#learningCountConfirm'),
};
let data = null;
let stats = null;
let currentBook = null;
let tabState = {};
let activeTab = TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'today';
let todayFilterIndex = 0;
let studyingSortIndex = 0;
let simpleSortIndex = 0;
let loadingTab = false;
let loadGeneration = 0;
let toastTimer = 0;
let shelterMode = 0;
let managing = false;
let selectedWordIds = new Set();
let revealedWordIds = new Set();
let pendingDialogAction = null;
let countChoices = [];
let selectedLearningCount = null;
let countBusy = false;
let countScrollTimer = 0;
let countScrollLockedUntil = 0;
let materialBookId = '';
let filterCalendar = null;
let filterFamiliarity = null;
let filterMode = 'date';
let filterPromise = null;

function show(message) {
  clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}

function shelterPreferenceKey() {
  return `${SHELTER_KEY_PREFIX}${currentBook?.user_id || ''}`;
}

function readShelterMode() {
  try {
    const value = Number(localStorage.getItem(shelterPreferenceKey()));
    return value === 1 || value === 2 ? value : 0;
  } catch {
    return 0;
  }
}

function persistShelterMode() {
  try {
    localStorage.setItem(shelterPreferenceKey(), String(shelterMode));
  } catch {
    // Native preference persistence is best-effort in restricted WebViews.
  }
}

function renderShelterControl() {
  refs.menu?.querySelectorAll('[data-shelter-mode]').forEach((button) => {
    const selected = Number(button.dataset.shelterMode) === shelterMode;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-checked', String(selected));
    const image = button.querySelector('img');
    if (image) image.src = selected ? SHELTER_SELECTED_ICON : SHELTER_UNSELECTED_ICON;
  });
}

function wordRow(word, options = {}) {
  const identity = String(word.vocabularyId || word.word || '');
  const ipa = word.ipaUs || word.ipaUk || '';
  const selected = selectedWordIds.has(identity);
  const hidden = shelterMode !== 0 && !revealedWordIds.has(identity);
  const hideWord = hidden && shelterMode === 2;
  const hideSense = hidden && shelterMode === 1;
  const selection = managing
    ? `<button class="word-select" type="button" data-android-id="com.shanbay.sentence:id/iv_checkbox" aria-label="${selected ? '\u53d6\u6d88\u9009\u62e9' : '\u9009\u62e9\u5355\u8bcd'}" aria-pressed="${selected}"><img src="${selected ? CHECKED_ICON : UNCHECKED_ICON}" alt=""></button>`
    : '';
  const wordShelter = hideWord
    ? '<span class="word-shelter" data-android-id="com.shanbay.sentence:id/iv_sense_shelter"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_pic_words_shelter.webp" alt=""></span>'
    : '';
  const senseShelter = hideSense
    ? '<i class="sense-shelter" data-android-id="com.shanbay.sentence:id/iv_shelter"></i>'
    : '';
  const meta = options.showMeta
    ? `<div class="word-meta" data-android-id="com.shanbay.sentence:id/container_words"><span data-android-id="com.shanbay.sentence:id/tv_create_date">${formatDate(word.createdAt)}</span><span data-android-id="com.shanbay.sentence:id/tv_source">\u6765\u6e90\uff1a${escapeHtml(word.appName || '\u6247\u8d1d\u5355\u8bcd')}</span></div>`
    : '';
  const tagLabel = word.reviewLabel === 'NEW' ? '\u65b0\u8bcd' : word.reviewLabel === 'REVIEW' ? '\u590d\u4e60\u8bcd' : '';
  const tag = tagLabel ? `<div class="review-tag" data-android-id="com.shanbay.sentence:id/tv_review"><span>${tagLabel}</span></div>` : '';
  return `${tag}<article class="word-item${hidden ? ' is-sheltered' : ''}${selected ? ' is-selected' : ''}" data-android-id="com.shanbay.sentence:id/word_item_view" data-word="${escapeHtml(word.word)}" data-vocabulary-id="${escapeHtml(identity)}" tabindex="0">
    <div class="word-head" data-android-id="com.shanbay.sentence:id/word_and_ipa_view">
      ${selection}
      <div class="word-copy" data-android-id="com.shanbay.sentence:id/container_texts">
        <div class="word-line"><strong class="word-main" data-android-id="com.shanbay.sentence:id/tv_word">${escapeHtml(word.word)}</strong><small data-android-id="com.shanbay.sentence:id/tv_ipa">${escapeHtml(ipa)}</small>${wordShelter}</div>
        <div class="sense-line" data-android-id="com.shanbay.sentence:id/layout_sense"><span class="sense-content${hideSense ? ' is-hidden' : ''}" data-android-id="com.shanbay.sentence:id/sense_wrapper"><b data-android-id="com.shanbay.sentence:id/tv_pos">${escapeHtml(word.pos)}</b><span data-android-id="com.shanbay.sentence:id/tv_sense">${escapeHtml(word.definitionCn || word.definitionEn)}</span></span>${senseShelter}</div>
        ${meta}
      </div>
      <button class="audio-button" type="button" data-audio="${escapeHtml(word.audioPath || word.audioUrl || '')}" data-android-id="com.shanbay.sentence:id/iv_audio" aria-label="\u64ad\u653e ${escapeHtml(word.word)}"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_media_icon_audio_v2.webp" alt=""></button>
    </div>
  </article><i class="word-divider" data-android-id="com.shanbay.sentence:id/view_divider"></i>`;
}

function renderManagementActions() {
  const visible = Boolean(managing && data);
  refs.management.hidden = !visible;
  refs.app.classList.toggle('is-managing', visible);
  refs.manageRemove.disabled = selectedWordIds.size === 0;
}

function renderWords(words, options = {}) {
  refs.list.innerHTML = words.map((word) => wordRow(word, options)).join('');
  refs.list.querySelectorAll('.word-item').forEach((row) => {
    const wordId = row.dataset.vocabularyId || row.dataset.word;
    const open = () => {
      if (managing) {
        toggleWordSelection(wordId);
        return;
      }
      if (shelterMode !== 0 && !revealedWordIds.has(wordId)) {
        revealedWordIds.add(wordId);
        setTab(activeTab, false);
        return;
      }
      location.href = `./search.html?q=${encodeURIComponent(row.dataset.word)}&vocab_id=${encodeURIComponent(wordId)}&from=notebook`;
    };
    row.addEventListener('click', (event) => {
      if (event.target.closest('.audio-button') || event.target.closest('.word-select')) return;
      open();
    });
    row.addEventListener('keydown', (event) => { if (event.key === 'Enter') open(); });
    row.querySelector('.word-select')?.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleWordSelection(wordId);
    });
  });
  refs.list.querySelectorAll('.audio-button').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!button.dataset.audio) return void 0;
      new Audio(button.dataset.audio).play().catch(() => void 0);
    });
  });
  renderManagementActions();
}

function renderEmpty(tab) {
  refs.list.innerHTML = `<div class="empty-state"><strong data-android-id="com.shanbay.sentence:id/tv_empty_title">${tab.empty.title}</strong><p data-android-id="com.shanbay.sentence:id/tv_empty_content">${tab.empty.content}</p></div>`;
}

function renderNotebookEmpty() {
  refs.list.innerHTML = '<div class="empty-state"><strong data-android-id="com.shanbay.sentence:id/iv_title">\u8fd8\u6ca1\u6709\u6dfb\u52a0\u751f\u8bcd\u54e6</strong><p data-android-id="com.shanbay.sentence:id/tv_subtitle">\u53ef\u5728\u67e5\u8bcd\u65f6\u5c06\u4e0d\u8ba4\u8bc6\u7684\u5355\u8bcd\u6dfb\u52a0\u8fdb\u751f\u8bcd\u672c\u65b9\u4fbf\u56de\u987e\u5662\uff5e</p></div>';
  renderManagementActions();
}

function mapEncryptedWord(item) {
  const vocab = item?.vocab_with_senses || item?.vocabulary || item || {};
  const wordlog = item?.wordlog || {};
  const sense = vocab?.senses?.[0] || {};
  const sound = vocab?.sound || sense.sound || {};
  return {
    vocabularyId: String(vocab?.vocabulary_id || vocab?.id || item?.vocab_id || wordlog?.vocab_id || ''),
    word: vocab?.word || vocab?.content || item?.word || '',
    ipaUs: sound.ipa_us || '',
    ipaUk: sound.ipa_uk || '',
    pos: sense.pos || '',
    definitionCn: sense.definition_cn || '',
    definitionEn: sense.definition_en || '',
    audioPath: (sound.audio_us_urls || [])[0] || (sound.audio_uk_urls || [])[0] || sound.audio_def_cn_url || '',
    audioUrl: '',
    reviewLabel: String(item?.type_of || item?.typeOf || '').toUpperCase(),
    createdAt: wordlog.created_at || item?.created_at || vocab?.created_at || '',
    appName: wordlog.app_name || '\u6247\u8d1d\u5355\u8bcd',
    senses: vocab?.senses || [],
  };
}

function renderTabLoading(message) {
  refs.list.innerHTML = `<div class="empty-state"><strong>${message}</strong></div>`;
  renderManagementActions();
}

function renderTabState() {
  const state = tabState[activeTab];
  if (!state) return;
  data = { book: currentBook, stats, ...state };
  refs.total.textContent = `${state.total} \u8bcd`;
  if (!state.words.length) {
    if (activeTab === 'studying' || activeTab === 'simple') renderEmpty(TABS[activeTab]);
    else renderNotebookEmpty();
    return;
  }
  renderWords(state.words, { showMeta: activeTab === 'unlearned' });
}

function controllerLabel() {
  if (activeTab === 'today') return TODAY_FILTER_OPTIONS[todayFilterIndex].label;
  if (activeTab === 'studying') return STUDYING_SORT_OPTIONS[studyingSortIndex].controlLabel;
  if (activeTab === 'simple') return SIMPLE_SORT_OPTIONS[simpleSortIndex].controlLabel;
  return '\u65f6\u95f4\u5012\u5e8f';
}

function renderControllerControl() {
  refs.sort.textContent = controllerLabel();
  refs.sortButton.hidden = activeTab === 'unlearned';
  refs.filterButton.hidden = activeTab !== 'studying';
  if (activeTab !== 'studying') closeFilterMenu();
  if (activeTab === 'unlearned') closeSortMenu();
}

function closeSortMenu() {
  refs.sortMenu.hidden = true;
}

function renderSortMenu() {
  let options = [];
  if (activeTab === 'today') {
    options = TODAY_FILTER_OPTIONS.map((item, index) => ({ ...item, index, selected: index === todayFilterIndex }));
  } else if (activeTab === 'studying') {
    options = STUDYING_SORT_OPTIONS.map((item, index) => ({ ...item, index, selected: index === studyingSortIndex, value: index }));
  } else if (activeTab === 'simple') {
    options = SIMPLE_SORT_OPTIONS.map((item, index) => ({ ...item, index, selected: index === simpleSortIndex, value: index }));
  }
  refs.sortMenu.innerHTML = options.map((item) => `<button type="button" role="menuitemradio" data-controller-index="${item.index}" aria-checked="${item.selected}" class="${item.selected ? 'is-selected' : ''}">${item.label}</button>`).join('');
  refs.sortMenu.querySelectorAll('[data-controller-index]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.controllerIndex);
      if (activeTab === 'today') todayFilterIndex = index;
      else if (activeTab === 'studying') studyingSortIndex = index;
      else if (activeTab === 'simple') simpleSortIndex = index;
      closeSortMenu();
      renderControllerControl();
      delete tabState[activeTab];
      loadTab(activeTab, 1, false);
    });
  });
}

function toggleSortMenu() {
  if (activeTab === 'unlearned') return;
  if (!refs.sortMenu.hidden) {
    closeSortMenu();
    return;
  }
  renderSortMenu();
  refs.sortMenu.hidden = false;
}

function closeFilterMenu() {
  refs.filterMenu.hidden = true;
}

function filterDateGroups() {
  return filterCalendar?.dates_group || filterCalendar?.datesGroup || [];
}

function renderFilterMenu() {
  refs.filterTabs.forEach((button) => button.classList.toggle('is-active', button.dataset.filterMode === filterMode));
  if (filterMode === 'familiar') {
    const values = Array.isArray(filterFamiliarity?.objects) ? filterFamiliarity.objects.map(Number) : [];
    const stars = [1, 2, 3, 4, 5];
    const labels = { 1: '\u4e00\u661f', 2: '\u4e8c\u661f', 3: '\u4e09\u661f', 4: '\u56db\u661f', 5: '\u4e94\u661f' };
    const icons = ['one', 'two', 'three', 'four', 'five'];
    refs.filterContent.innerHTML = `<div class="notebook-filter-stars">${stars.map((star, index) => values.includes(star)
      ? `<button class="notebook-filter-star" type="button" data-familiarity="${star}"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_${icons[index]}_star.webp" alt=""><span>${labels[star]}</span></button>`
      : `<div class="notebook-filter-star"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_icon_${icons[index]}_star.webp" alt=""><span>\u6682\u65e0${labels[star]}\u5355\u8bcd</span></div>`).join('')}</div>`;
    refs.filterContent.querySelectorAll('[data-familiarity]').forEach((button) => button.addEventListener('click', () => {
      closeFilterMenu();
      void 0;
    }));
    return;
  }
  const groups = filterDateGroups();
  if (!groups.length) {
    refs.filterContent.innerHTML = '<div class="notebook-filter-empty">\u6682\u65e0\u53ef\u7b5b\u9009\u65e5\u671f</div>';
    return;
  }
  refs.filterContent.innerHTML = groups.map((group) => {
    const ym = String(group.ym_date || group.ymDate || '');
    const dates = Array.isArray(group.dates) ? group.dates : [];
    return `<h3>${escapeHtml(ym)}</h3><div class="notebook-filter-calendar">${dates.map((date) => `<button class="notebook-filter-date is-enabled" type="button" data-filter-date="${escapeHtml(date)}">${escapeHtml(String(date).slice(-2))}</button>`).join('')}</div>`;
  }).join('');
  refs.filterContent.querySelectorAll('[data-filter-date]').forEach((button) => button.addEventListener('click', () => {
    closeFilterMenu();
    location.href = `/shanbay-web/words/app/words-table?shanbay_immersive_mode=true&source=1&word_type=1&date=${encodeURIComponent(button.dataset.filterDate)}`;
  }));
}

async function loadFilterCatalog() {
  if (filterCalendar && filterFamiliarity) return;
  if (filterPromise) return filterPromise;
  filterPromise = (async () => {
    const current = await ShanbayApi.get('/wordsapp/user_material_books/current');
    materialBookId = String(current?.materialbook_id || current?.materialbook?.id || '');
    if (!materialBookId) throw new Error('\u5f53\u524d\u8bcd\u4e66\u7f3a\u5c11 materialbook_id');
    const [calendar, familiarity] = await Promise.all([
      ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(materialBookId)}/learning/calendar`),
      ShanbayApi.get('/wordscollection/learning/words/learning_items/familiarity').catch(() => ({ objects: [] })),
    ]);
    filterCalendar = calendar;
    filterFamiliarity = familiarity;
  })().finally(() => { filterPromise = null; });
  return filterPromise;
}

async function openFilterMenu() {
  closeSortMenu();
  refs.filterMenu.hidden = false;
  refs.filterContent.innerHTML = '<div class="notebook-filter-empty">\u6b63\u5728\u8bfb\u53d6\u7b5b\u9009\u6570\u636e\u2026</div>';
  try {
    await loadFilterCatalog();
    renderFilterMenu();
  } catch (error) {
    refs.filterContent.innerHTML = `<div class="notebook-filter-empty">\u7b5b\u9009\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${escapeHtml(error.message)}</div>`;
  }
}

async function loadTab(tab, page = 1, append = false) {
  if (!TAB_ENDPOINTS[tab]) return false;
  const generation = ++loadGeneration;
  loadingTab = true;
  if (activeTab === tab) {
    if (!append) {
      refs.total.textContent = '--';
      renderTabLoading('\u6b63\u5728\u8bfb\u53d6\u8bcd\u8868\u2026');
    }
  }
  const bookType = Number(currentBook?.book_type ?? 0);
  const params = tab === 'today'
    ? { type_of: TODAY_FILTER_OPTIONS[todayFilterIndex].value, ipp: PAGE_SIZE, page, book_type: bookType }
    : tab === 'studying'
      ? { order_by: STUDYING_SORT_OPTIONS[studyingSortIndex].orderBy, order: STUDYING_SORT_OPTIONS[studyingSortIndex].order, ipp: PAGE_SIZE, page, book_type: bookType }
      : tab === 'simple'
        ? { order_by: SIMPLE_SORT_OPTIONS[simpleSortIndex].orderBy, order: SIMPLE_SORT_OPTIONS[simpleSortIndex].order, ipp: PAGE_SIZE, page, book_type: bookType }
        : { order_by: 'CREATED_AT', order: 'DESC', ipp: PAGE_SIZE, page, book_type: bookType };
  try {
    const payload = await ShanbayApi.get(TAB_ENDPOINTS[tab], params);
    if (payload?.data && !window.bays4?.d) throw new Error('\u79bb\u7ebf\u8bcd\u8868\u89e3\u5bc6\u7ec4\u4ef6\u4e0d\u53ef\u7528');
    const decoded = payload?.data ? JSON.parse(window.bays4.d(payload.data)) : payload;
    if (generation !== loadGeneration) return false;
    const rows = (decoded?.objects || []).map(mapEncryptedWord).filter((word) => word.word);
    const previous = append ? (tabState[tab]?.words || []) : [];
    const total = Number(decoded?.total || rows.length);
    const pageSize = Number(decoded?.ipp || PAGE_SIZE);
    tabState[tab] = {
      tab,
      words: [...previous, ...rows],
      total,
      page: Number(decoded?.page || page),
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
    if (activeTab === tab) {
      renderTabState();
      ShanbayApi.markSource('api');
    }
    return true;
  } catch (error) {
    if (generation !== loadGeneration || activeTab !== tab) return false;
    tabState[tab] = { tab, words: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 1 };
    refs.total.textContent = '0 \u8bcd';
    refs.list.innerHTML = `<div class="empty-state"><strong>\u8bcd\u8868\u8bfb\u53d6\u5931\u8d25</strong><p>${escapeHtml(error.message)}</p></div>`;
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    void 0;
    return false;
  } finally {
    if (generation === loadGeneration) loadingTab = false;
  }
}

async function setTab(name, updateHash = true) {
  if (!TABS[name]) name = 'today';
  const changed = activeTab !== name;
  activeTab = name;
  if (changed) {
    selectedWordIds.clear();
    revealedWordIds.clear();
    closeSortMenu();
  }
  refs.tabs.forEach((button) => {
    const active = button.dataset.tab === name;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  renderControllerControl();
  if (updateHash) history.replaceState(null, '', `#${name}`);
  if (tabState[name]) {
    renderTabState();
  } else {
    await loadTab(name, 1, false);
  }
  refs.scroll.scrollTop = 0;
}

function closeMenu() {
  refs.menu.hidden = true;
  refs.menuBackdrop.hidden = true;
}

function openMenu() {
  renderShelterControl();
  refs.menu.hidden = false;
  refs.menuBackdrop.hidden = false;
}

function setShelterMode(mode) {
  shelterMode = mode === 1 || mode === 2 ? mode : 0;
  revealedWordIds.clear();
  persistShelterMode();
  renderShelterControl();
  closeMenu();
  setTab(activeTab, false);
}

function toggleWordSelection(wordId) {
  if (!managing || !wordId) return;
  if (selectedWordIds.has(wordId)) selectedWordIds.delete(wordId);
  else selectedWordIds.add(wordId);
  setTab(activeTab, false);
}

function enterManagement() {
  managing = true;
  selectedWordIds.clear();
  closeMenu();
  setTab(activeTab, false);
}

function exitManagement() {
  managing = false;
  selectedWordIds.clear();
  renderManagementActions();
  setTab(activeTab, false);
}

function closeConfirm() {
  refs.dialogOverlay.hidden = true;
  refs.dialogSubmit.disabled = false;
  pendingDialogAction = null;
}

function openConfirm({ title, body, action }) {
  pendingDialogAction = action;
  refs.dialogTitle.textContent = title;
  refs.dialogBody.innerHTML = body;
  refs.dialogSubmit.disabled = false;
  refs.dialogOverlay.hidden = false;
}

function allVocabularyIds() {
  return [...new Set((data?.words || []).map((word) => String(word.vocabularyId || '')).filter(Boolean))];
}

async function deleteVocabularyIds(vocabularyIds) {
  const ids = [...new Set((vocabularyIds || []).filter(Boolean))];
  if (!ids.length) return;
  await ShanbayApi.request(`/wordscollection/words?book_type=${Number(currentBook?.book_type ?? 0)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ vocab_ids: ids }),
  });
}

function updateLearningCountSelectionStyles() {
  refs.countPicker.querySelectorAll('[data-count]').forEach((button) => {
    const selected = Number(button.dataset.count) === selectedLearningCount;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-selected', String(selected));
  });
}

function renderLearningCountPicker() {
  refs.countPicker.innerHTML = countChoices.map((value) => `<button class="learning-count-option" type="button" role="option" data-count="${value}" aria-selected="${value === selectedLearningCount}">${value}</button>`).join('');
  updateLearningCountSelectionStyles();
  refs.countPicker.querySelectorAll('[data-count]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedLearningCount = Number(button.dataset.count);
      countScrollLockedUntil = Date.now() + 500;
      updateLearningCountSelectionStyles();
      refs.countPicker.querySelector(`[data-count="${selectedLearningCount}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  });
}

function scrollLearningCountToSelected(behavior = 'auto') {
  const button = refs.countPicker.querySelector(`[data-count="${selectedLearningCount}"]`);
  button?.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
}

function updateLearningCountFromScroll() {
  if (Date.now() < countScrollLockedUntil) return;
  const picker = refs.countPicker;
  const center = picker.scrollLeft + picker.clientWidth / 2;
  let nearest = null;
  let distance = Infinity;
  picker.querySelectorAll('[data-count]').forEach((button) => {
    const buttonCenter = button.offsetLeft + button.offsetWidth / 2;
    const nextDistance = Math.abs(buttonCenter - center);
    if (nextDistance < distance) {
      distance = nextDistance;
      nearest = Number(button.dataset.count);
    }
  });
  if (nearest !== null && nearest !== selectedLearningCount) {
    selectedLearningCount = nearest;
    updateLearningCountSelectionStyles();
  }
}

async function openLearningCountDialog() {
  closeMenu();
  refs.countOverlay.hidden = false;
  refs.countPicker.innerHTML = '<span class="empty-state">正在读取</span>';
  refs.countConfirm.disabled = true;
  try {
    const [choicesPayload, currentPayload] = await Promise.all([
      ShanbayApi.get('/wordscollection/learning/count_choices'),
      ShanbayApi.get('/wordscollection/learning/count'),
    ]);
    countChoices = Array.isArray(choicesPayload?.count_choices)
      ? choicesPayload.count_choices.map(Number).filter(Number.isFinite)
      : [];
    if (!countChoices.length) throw new Error('学习数量选项为空');
    const current = Number(currentPayload?.value);
    selectedLearningCount = countChoices.includes(current) ? current : countChoices[0];
    renderLearningCountPicker();
    refs.countConfirm.disabled = false;
    requestAnimationFrame(() => scrollLearningCountToSelected('auto'));
  } catch (error) {
    refs.countOverlay.hidden = true;
    void 0;
  }
}

function closeLearningCountDialog() {
  if (countBusy) return;
  refs.countOverlay.hidden = true;
}

async function confirmLearningCount() {
  if (countBusy || selectedLearningCount === null) return;
  countBusy = true;
  refs.countConfirm.disabled = true;
  try {
    await ShanbayApi.post('/wordscollection/learning/count', { value: selectedLearningCount });
    refs.countOverlay.hidden = true;
    show('修改成功');
  } catch (error) {
    void 0;
  } finally {
    countBusy = false;
    refs.countConfirm.disabled = false;
  }
}

async function reloadNotebook() {
  const bootstrap = await loadFromApi();
  currentBook = bootstrap.book;
  stats = bootstrap.stats;
  tabState = {};
  shelterMode = readShelterMode();
  selectedWordIds.clear();
  revealedWordIds.clear();
  renderShelterControl();
  await loadTab(activeTab, 1, false);
  ShanbayApi.markSource('api');
}

refs.tabs.forEach((button) => button.addEventListener('click', () => setTab(button.dataset.tab)));
document.querySelectorAll('[data-href]').forEach((button) => button.addEventListener('click', () => {
  location.href = button.dataset.href;
}));
refs.sortButton.addEventListener('click', (event) => {
  event.stopPropagation();
  closeFilterMenu();
  toggleSortMenu();
});
refs.filterButton.addEventListener('click', (event) => {
  event.stopPropagation();
  closeSortMenu();
  if (refs.filterMenu.hidden) openFilterMenu(); else closeFilterMenu();
});
refs.filterTabs.forEach((button) => button.addEventListener('click', () => {
  filterMode = button.dataset.filterMode === 'familiar' ? 'familiar' : 'date';
  renderFilterMenu();
}));
document.addEventListener('click', (event) => {
  if (!refs.sortMenu.hidden && !event.target.closest('#notebookSortMenu') && !event.target.closest('#notebookSort')) closeSortMenu();
  if (!refs.filterMenu.hidden && !event.target.closest('#notebookFilterMenu') && !event.target.closest('#notebookFilter')) closeFilterMenu();
});
refs.scroll.addEventListener('scroll', () => {
  const state = tabState[activeTab];
  if (loadingTab || !state || state.page >= state.totalPages) return;
  if (refs.scroll.scrollTop + refs.scroll.clientHeight < refs.scroll.scrollHeight - 80) return;
  loadTab(activeTab, state.page + 1, true);
});
document.querySelector('#notebookMenu').addEventListener('click', openMenu);
refs.menuBackdrop.addEventListener('click', closeMenu);
refs.menu.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.shelterMode !== undefined) {
    setShelterMode(Number(button.dataset.shelterMode));
    return;
  }
  const action = button.dataset.favoriteAction;
  if (action === 'task') {
    openLearningCountDialog();
    return;
  }
  if (action === 'manage') {
    enterManagement();
    return;
  }
  if (action === 'add') {
    closeMenu();
    const bookType = Number(currentBook?.book_type ?? 0);
    location.href = `./add-word.html?book_type=${bookType}`;
    return;
  }
  if (action === 'clear') {
    closeMenu();
    openConfirm({
      title: '\u786e\u5b9a\u79fb\u9664\u751f\u8bcd\u672c\u5185\u6240\u6709\u5355\u8bcd\u5417\uff1f',
      body: '<div class="favorite-confirm-tip">\u25aa \u8be5\u64cd\u4f5c\u4e0d\u53ef\u64a4\u9500<br><br>\u25aa \u751f\u8bcd\u672c\u5185\u7684\u5b66\u4e60\u8bb0\u5f55\u4e5f\u5c06\u88ab\u6e05\u7a7a</div>',
      action: async () => {
        await deleteVocabularyIds(allVocabularyIds());
        await reloadNotebook();
        void 0;
      },
    });
  }
});
refs.manageCancel.addEventListener('click', exitManagement);
refs.manageRemove.addEventListener('click', () => {
  if (!selectedWordIds.size) return;
  openConfirm({
    title: '\u771f\u7684\u8981\u79fb\u9664\u8fd9\u4e9b\u751f\u8bcd\u5417\uff1f',
    body: '<div>\u8fd9\u4e9b\u751f\u8bcd\u5df2\u6709\u5b66\u4e60\u8bb0\u5f55\uff0c\u5220\u9664\u540e\u5b66\u4e60\u8bb0\u5f55\u4e5f\u4f1a\u88ab\u6e05\u9664\uff0c\u8bf7\u786e\u8ba4\u662f\u5426\u9700\u8981\u5220\u9664\u3002</div><div class="favorite-confirm-tip">Tips\uff1a\u5e0c\u671b\u4fdd\u7559\u5b66\u4e60\u8bb0\u5f55\u7684\u540c\u65f6\u4e0d\u518d\u590d\u4e60\u8fd9\u4e9b\u5355\u8bcd\uff1f\u53ef\u4ee5\u5c06\u5b83\u4eec\u6807\u8bb0\u4e3a\u7b80\u5355\u8bcd\u54e6~</div>',
    action: async () => {
      await deleteVocabularyIds([...selectedWordIds]);
      exitManagement();
      await reloadNotebook();
      void 0;
    },
  });
});
refs.countConfirm.addEventListener('click', confirmLearningCount);
refs.countOverlay.addEventListener('click', (event) => {
  if (event.target === refs.countOverlay) closeLearningCountDialog();
});
refs.countPicker.addEventListener('scroll', () => {
  window.clearTimeout(countScrollTimer);
  countScrollTimer = window.setTimeout(updateLearningCountFromScroll, 80);
});
refs.dialogCancel.addEventListener('click', closeConfirm);
refs.dialogSubmit.addEventListener('click', async () => {
  if (!pendingDialogAction) return;
  refs.dialogSubmit.disabled = true;
  try {
    await pendingDialogAction();
    closeConfirm();
  } catch (error) {
    refs.dialogSubmit.disabled = false;
    void 0;
  }
});
refs.dialogOverlay.addEventListener('click', (event) => {
  if (event.target === refs.dialogOverlay) return;
});
document.querySelector('#exportWords').addEventListener('click', () => {
  const wordType = WORD_TYPE_BY_TAB[activeTab] ?? 0;
  const bookType = Number(currentBook?.book_type ?? 0);
  let url = `/shanbay-web/words/app/words-table?shanbay_immersive_mode=true&source=1&word_type=${wordType}`;
  if (bookType) url += `&book_type=${bookType}`;
  location.href = url;
});
window.addEventListener('hashchange', () => setTab(location.hash.slice(1), false));

async function loadFromApi() {
  const books = await ShanbayApi.get('/wordscollection/user_words_collection_books');
  const book = books?.objects?.[0] || {};
  const bookType = Number(book.book_type ?? 0);
  const statistics = await ShanbayApi.get('/wordscollection/statistics', { book_type: bookType }).catch(() => null);
  return { book, stats: statistics };
}

(async () => {
  ShanbayApi.markSource('loading');
  refs.total.textContent = '--';
  refs.list.innerHTML = '<div class="empty-state"><strong>\u751f\u8bcd\u672c\u8bfb\u53d6\u5931\u8d25</strong><p>\u7b49\u5f85\u751f\u8bcd\u672c\u63a5\u53e3\u8fd4\u56de\u3002</p></div>';
  try {
    const bootstrap = await loadFromApi();
    currentBook = bootstrap.book;
    stats = bootstrap.stats;
    shelterMode = readShelterMode();
    renderShelterControl();
    renderControllerControl();
    await setTab(activeTab, false);
    ShanbayApi.markSource('api');
  } catch (apiError) {
    console.warn('notebook live API unavailable', apiError.status || apiError.message);
    ShanbayApi.markSource('unavailable', { reason: apiError.status || apiError.message });
    refs.total.textContent = '0 \u8bcd';
    refs.list.innerHTML = `<div class="empty-state"><strong>\u751f\u8bcd\u672c\u8bfb\u53d6\u5931\u8d25</strong><p>${escapeHtml(apiError.message)}</p></div>`;
    void 0;
  }
})();
  return () => {
    environment.cleanup();
  };
}
