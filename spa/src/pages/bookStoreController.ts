// Generated from the reverse-engineered book-store.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface BookStoreControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
  pokedexMode?: boolean;
}

export function mountBookStoreController(root: HTMLElement, controllerOptions: BookStoreControllerOptions): () => void {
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

const tabsElement = document.querySelector('#storeTabs');
const activeTagLabel = document.querySelector('#storeActiveTag');
const bookList = document.querySelector('#storeBookList');
const moreButton = document.querySelector('#storeMore');
const tagOverlay = document.querySelector('#tagOverlay');
const tagPanelTitle = document.querySelector('#tagPanelTitle');
const hotTagList = document.querySelector('#hotTagList');
const normalTagList = document.querySelector('#normalTagList');
const searchOverlay = document.querySelector('#searchOverlay');
const searchInput = document.querySelector('#storeSearchInput');
const searchResults = document.querySelector('#storeSearchResults');
const detailOverlay = document.querySelector('#bookDetailOverlay');
const detailName = document.querySelector('#detailName');
const detailBalance = document.querySelector('#detailBalance');
const detailCharge = document.querySelector('#detailCharge');
const detailPrice = document.querySelector('#detailPrice');
const toast = document.querySelector('#storeToast');
const expansionOverlay = document.querySelector('#expansionPackOverlay');
const expansionDialog = document.querySelector('#expansionPackDialog');
const expansionBalance = document.querySelector('#expansionPackBalance');
const expansionList = document.querySelector('#expansionPackList');
const expansionCharge = document.querySelector('#expansionPackCharge');
const expansionPay = document.querySelector('#expansionPackPay');
let toastTimer = 0;
let searchTimer = 0;
let tabs = [];
let activeTab = null;
let activeTag = null;
let selectedBook = null;
let selectionInProgress = false;
let selectedExpansionPackId = '';
let expansionPackBalance = 0;
let expansionPackRequest = 0;
let expansionPackData = [];
let bookActivities = [];
let bookActivitiesTag = '';
const requestedTagId = new URLSearchParams(location.search).get('tag') || '';
let pokedexCatalog = null;
let pokedexBookId = '';
let pokedexSelectedCategory = null;
let pokedexView = 'categories';
let pokedexBookIcon = '';
let tabDrag = null;
let suppressTabClick = false;
const POKEDEX_GROUP_ICONS = {
  form: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_word_test_new.webp',
  grammar: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_learning_profile_bar.webp',
  morph: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_notes_my_favorite_book_cover.webp',
  frequency: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_data.webp',
  domain: '/apk-resources/res/drawable-xxhdpi/biz_words_book_icon_plan_title_circle.webp',
  scene: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_favorites_new.webp',
  emotion: '/apk-resources/res/drawable-xxhdpi/biz_words_checkin_goto.webp',
  register: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_learn_setting.png',
  logic: '/apk-resources/res/drawable-xxhdpi/biz_words_book_setting_seed.webp',
  application: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_home_more.png',
};
if (controllerOptions.pokedexMode) {
  const searchLabel = document.querySelector('#storeSearchEntry span');
  if (searchLabel) searchLabel.textContent = '搜索图鉴';
  searchInput.placeholder = '搜索图鉴';
  tabsElement.setAttribute('aria-label', '图鉴分类');
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function proxyWebUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url, location.href);
    if (parsed.hostname === 'web.shanbay.com') return `./shanbay-web${parsed.pathname}${parsed.search}${parsed.hash}`;
    return parsed.href;
  } catch {
    return url;
  }
}

function findTagById(id) {
  for (const tab of tabs) {
    const tag = (tab.tags || []).find((item) => item.id === id);
    if (tag) return tag;
  }
  return null;
}

async function loadBookActivities() {
  const tagId = activeTag?.id || '';
  if (!tagId) {
    bookActivities = [];
    bookActivitiesTag = '';
    return;
  }
  try {
    const payload = await ShanbayApi.get('/wordsutils/book_activities/material_books', { tag_id: tagId });
    if (tagId !== (activeTag?.id || '')) return;
    bookActivities = payload?.objects || [];
    bookActivitiesTag = tagId;
  } catch {
    if (tagId === (activeTag?.id || '')) {
      bookActivities = [];
      bookActivitiesTag = tagId;
    }
  }
}

function matchingBookActivity(bookId) {
  if (!bookId || bookActivitiesTag !== (activeTag?.id || '')) return null;
  return bookActivities.find((activity) => {
    const activityBook = activity?.book || {};
    return String(activityBook.id || activityBook.materialbook_id || '') === String(bookId);
  }) || null;
}

async function selectBookFission(book, activity) {
  const activityId = activity?.book_activity_id || activity?.bookActivityId || '';
  if (!activityId) return false;
  const status = await ShanbayApi.get(`/wordsutils/book_activities/${encodeURIComponent(activityId)}/user_finish_status`);
  const finishStatus = Number(status?.finish_status ?? status?.finishStatus ?? 0);
  if (finishStatus !== 1) {
    const activityUrl = activity?.book_activity_url || activity?.bookActivityUrl || '';
    if (!activityUrl) {
      showToast('单词书裂变url异常');
      return true;
    }
    location.href = proxyWebUrl(activityUrl);
    return true;
  }
  const desk = await ShanbayApi.get('/wordsapp/user_desk');
  const total = Number(desk?.user_material_books_total || 0);
  const capacity = Number(desk?.capacity || 0);
  if (capacity && total > capacity) {
    await showExpansionPackDialog();
    return true;
  }
  sessionStorage.setItem('shanbei:book-plan-selected-book', JSON.stringify(book));
  location.href = `./book-plan.html?book=${encodeURIComponent(book.id || '')}`;
  return true;
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function bookRow(book, source = 'store') {
  const row = el('button', 'store-book-row');
  row.type = 'button';
  row.dataset.bookId = book.id || '';
  row.dataset.source = source;
  const cover = el('div', 'store-book-cover');
  const image = el('img');
  image.src = book.icon_url || book.icon_urls?.[0] || '';
  image.alt = book.name || '';
  cover.append(image);
  const copy = el('div', 'store-book-copy');
  copy.append(el('strong', 'store-book-name', book.name || ''));
  copy.append(el('p', 'store-book-desc', book.description || book.note || ''));
  const meta = el('div', 'store-book-meta');
  meta.append(el('span', '', `${Number(book.total_count || 0)}词`));
  if (book.is_recommended) {
    const hot = el('img');
    hot.src = '/apk-resources/res/drawable-xxhdpi/biz_words_book_icon_hot.webp';
    hot.alt = '';
    meta.append(hot);
  }
  copy.append(meta);
  row.append(cover, copy);
  row.addEventListener('click', () => selectBook(book));
  return row;
}

function renderBooks(books) {
  if (controllerOptions.pokedexMode) return renderPokedexCategories(filteredPokedexCategories());
  books = (books || []).filter((book) => !String(book?.id || '').startsWith('customBook'));
  bookList.replaceChildren();
  if (!books.length) {
    bookList.append(el('div', 'store-empty', '没有找到单词书'));
    return;
  }
  books.forEach((book) => bookList.append(bookRow(book)));
}

function pokedexCategoryRow(category) {
  const row = el('button', 'store-book-row');
  row.type = 'button';
  row.dataset.categoryId = String(category.id);
  row.dataset.source = 'pokedex';
  const cover = el('div', 'store-book-cover');
  const image = el('img');
  image.src = pokedexBookIcon || POKEDEX_GROUP_ICONS[category.group_key] || '';
  image.alt = category.name || '';
  cover.append(image);
  const copy = el('div', 'store-book-copy');
  copy.append(el('strong', 'store-book-name', category.name || ''));
  copy.append(el('p', 'store-book-desc', category.definition || ''));
  const meta = el('div', 'store-book-meta');
  meta.append(el('span', '', `${Number(category.word_count || 0).toLocaleString('zh-CN')} \u4e2a\u5355\u8bcd`));
  copy.append(meta);
  row.append(cover, copy);
  row.addEventListener('click', () => controllerOptions.navigateInternal('/study?pokedex=' + encodeURIComponent(category.id)));
  return row;
}

function pokedexWordRow(word, category, isBack = false) {
  const row = el('button', 'store-book-row');
  row.type = 'button';
  row.dataset.source = isBack ? 'pokedex-back' : 'pokedex-word';
  const cover = el('div', 'store-book-cover');
  const image = el('img');
  image.src = pokedexBookIcon || POKEDEX_GROUP_ICONS[category.group_key] || '';
  image.alt = '';
  cover.append(image);
  const copy = el('div', 'store-book-copy');
  copy.append(el('strong', 'store-book-name', isBack ? '\u8fd4\u56de\u56fe\u9274' : word.word));
  copy.append(el('p', 'store-book-desc', isBack ? category.name : (word.definition_cn || (word.pos || []).join(' '))));
  const meta = el('div', 'store-book-meta');
  meta.append(el('span', '', isBack ? `${Number(category.word_count || 0).toLocaleString('zh-CN')} \u4e2a\u5355\u8bcd` : (word.ipa_uk || word.ipa_us || '')));
  copy.append(meta);
  row.append(cover, copy);
  if (isBack) row.addEventListener('click', () => { void loadPokedexCategories(); });
  return row;
}

function renderPokedexCategories(categories) {
  bookList.replaceChildren();
  pokedexView = 'categories';
  if (!categories.length) {
    bookList.append(el('div', 'store-empty', '\u6ca1\u6709\u627e\u5230\u56fe\u9274'));
    return;
  }
  categories.forEach((category) => bookList.append(pokedexCategoryRow(category)));
}

function filteredPokedexCategories() {
  const categories = pokedexCatalog?.categories || [];
  return categories.filter((category) => {
    if (activeTab?.id && category.group_key !== activeTab.id) return false;
    if (activeTag?.name && category.method !== activeTag.name) return false;
    return true;
  });
}

async function loadPokedexCategories() {
  renderActiveTag();
  pokedexView = 'categories';
  bookList.replaceChildren(el('div', 'store-loading', '\u6b63\u5728\u8bfb\u53d6\u56fe\u9274\u2026'));
  try {
    renderPokedexCategories(filteredPokedexCategories());
    ShanbayApi.markSource('api');
  } catch (error) {
    bookList.replaceChildren(el('div', 'store-empty', error.message));
    ShanbayApi.markSource('unavailable', { reason: error.message });
  }
}

function openPokedexDetail(category) {
  pokedexSelectedCategory = category;
  detailName.textContent = category.name || '';
  detailBalance.textContent = `${Number(category.word_count || 0).toLocaleString('zh-CN')} \u4e2a\u5355\u8bcd`;
  detailCharge.hidden = true;
  detailPrice.textContent = category.definition || '';
  document.querySelector('#detailAction').textContent = '\u67e5\u770b\u8bcd\u8868';
  detailOverlay.hidden = false;
}

async function openPokedexCategoryWords() {
  const category = pokedexSelectedCategory;
  if (!category) return;
  bookList.replaceChildren(el('div', 'store-loading', '\u6b63\u5728\u8bfb\u53d6\u56fe\u9274\u2026'));
  try {
    const payload = await ShanbayApi.get(`/pokedex/categories/${category.id}/words`, {
      page: 1,
      ipp: 60,
      book_id: pokedexBookId,
    });
    pokedexView = 'words';
    const rows = [pokedexWordRow({}, category, true)];
    (payload.words || []).forEach((word) => rows.push(pokedexWordRow(word, category, false)));
    bookList.replaceChildren(...rows);
    ShanbayApi.markSource('api');
  } catch (error) {
    bookList.replaceChildren(el('div', 'store-empty', error.message));
    ShanbayApi.markSource('unavailable', { reason: error.message });
  }
}

function renderTabs() {
  tabsElement.replaceChildren(...tabs.map((tab) => {
    const button = el('button', `store-tab${tab.id === activeTab?.id ? ' is-active' : ''}`, tab.name || '');
    button.type = 'button';
    button.addEventListener('click', async () => {
      if (tab.id === activeTab?.id) return;
      activeTab = tab;
      activeTag = tab.tags?.[0] || null;
      renderTabs();
      renderActiveTag();
      await loadBooks();
    });
    return button;
  }));
}

function renderActiveTag() {
  activeTagLabel.textContent = `${activeTab?.name || ''} · ${activeTag?.name || ''}`;
}

function renderPokedexTagOverlay() {
  tagPanelTitle.textContent = '\u5168\u90e8\u56fe\u9274';
  const panel = tagPanelTitle.parentElement;
  panel.querySelectorAll('.store-tag-group').forEach((node) => node.remove());
  const groups = pokedexCatalog?.groups || [];
  const categories = pokedexCatalog?.categories || [];
  groups.forEach((group) => {
    const section = el('div', 'store-tag-group');
    section.append(el('span', '', group.name || ''));
    const list = el('div', 'store-tag-list');
    categories.filter((category) => category.group_key === group.key).forEach((category) => {
      const chip = el('button', `store-tag-chip${category.id === pokedexSelectedCategory?.id ? ' is-active' : ''}`, category.name || '');
      chip.type = 'button';
      chip.dataset.categoryId = String(category.id);
      chip.addEventListener('click', async () => {
        activeTab = tabs.find((tab) => tab.id === category.group_key) || activeTab;
        activeTag = activeTab?.tags?.find((tag) => tag.name === category.method) || activeTab?.tags?.[0] || null;
        pokedexSelectedCategory = category;
        tagOverlay.hidden = true;
        moreButton.setAttribute('aria-expanded', 'false');
        renderTabs();
        await loadPokedexCategories();
      });
      list.append(chip);
    });
    section.append(list);
    panel.append(section);
  });
}

function renderTagOverlay() {
  if (controllerOptions.pokedexMode) return renderPokedexTagOverlay();
  tagPanelTitle.textContent = activeTab?.name || '';
  const tags = activeTab?.tags || [];
  hotTagList.replaceChildren();
  normalTagList.replaceChildren();
  tags.forEach((tag) => {
    const button = el('button', `store-tag-chip${tag.id === activeTag?.id ? ' is-active' : ''}`, tag.name || '');
    button.type = 'button';
    button.addEventListener('click', async () => {
      activeTag = tag;
      tagOverlay.hidden = true;
      moreButton.setAttribute('aria-expanded', 'false');
      await loadBooks();
    });
    (tag.id === activeTag?.id ? hotTagList : normalTagList).append(button);
  });
  if (!hotTagList.childNodes.length) hotTagList.append(el('span', 'store-loading', '暂无热门标签'));
}

async function loadBooks() {
  if (controllerOptions.pokedexMode) return loadPokedexCategories();
  renderActiveTag();
  bookList.replaceChildren(el('div', 'store-loading', '正在读取单词书…'));
  ShanbayApi.markSource('loading');
  try {
    const payload = await ShanbayApi.getAll('/wordsapp/material_books', {
      tab_id: activeTab?.id || '',
      tag_id: activeTag?.id || '',
      ipp: 20,
    });
    renderBooks(payload.objects || []);
    await loadBookActivities();
    ShanbayApi.markSource('api');
  } catch (error) {
    bookList.replaceChildren(el('div', 'store-empty', `单词书加载失败：${error.message}`));
    ShanbayApi.markSource('unavailable', { reason: error.message });
  }
}

async function showBookPayDialog(book) {
  selectedBook = book;
  detailName.textContent = book.name || '';
  detailBalance.textContent = '';
  detailPrice.textContent = `${Number(book.coins || 0)}\u8d1d\u58f3`;
  detailOverlay.hidden = false;
  try {
    const account = await ShanbayApi.get('/oc/coins/user_accounts');
    if (selectedBook !== book) return;
    window.clearTimeout(toastTimer);
    toast.classList.remove('is-visible');
    detailBalance.textContent = `\u4f60\u7684\u4f59\u989d\uff1a${Number(account?.balance || 0)} \u8d1d\u58f3`;
  } catch {
    detailBalance.textContent = '';
  }
}

function openBookTask(book) {
  sessionStorage.setItem('shanbei:book-task-selected-book', JSON.stringify(book));
  location.href = `./book-task.html?book=${encodeURIComponent(book.id || '')}`;
}

function closeExpansionPackDialog() {
  expansionPackRequest += 1;
  expansionOverlay.hidden = true;
  expansionPackData = [];
  selectedExpansionPackId = '';
}

function renderExpansionPackSelection() {
  expansionList.querySelectorAll('[data-expansion-pack-id]').forEach((row) => {
    const selected = row.dataset.expansionPackId === selectedExpansionPackId;
    row.classList.toggle('is-selected', selected);
    row.setAttribute('aria-checked', String(selected));
    const icon = row.querySelector('[data-android-id$=":id/iv_select_status"]');
    if (icon) {
      icon.src = selected
        ? '/apk-resources/res/drawable-xxhdpi/biz_words_widget_icon_selected.webp'
        : '/apk-resources/res/drawable-xxhdpi/biz_words_widget_icon_unselected.webp';
    }
  });
  expansionPay.disabled = !selectedExpansionPackId;
  expansionPay.classList.toggle('is-disabled', !selectedExpansionPackId);
}

function renderExpansionPacks(packs, balance) {
  expansionPackBalance = Number(balance || 0);
  expansionPackData = Array.isArray(packs) ? packs : [];
  expansionBalance.textContent = `\u4f60\u7684\u4f59\u989d\uff1a${expansionPackBalance}\u8d1d\u58f3`;
  expansionList.replaceChildren();
  expansionPackData.forEach((pack) => {
    const row = el('button', 'store-expansion-item');
    row.type = 'button';
    row.dataset.expansionPackId = pack.id || '';
    row.dataset.androidId = 'com.shanbay.sentence:id/container';
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', 'false');
    const goods = el('span', 'store-expansion-goods', `${Number(pack.increment || 0)}\u672c /`);
    goods.dataset.androidId = 'com.shanbay.sentence:id/tv_goods';
    const copy = el('span', 'store-expansion-copy');
    const coins = el('strong', 'store-expansion-coins', `${Number(pack.coins || 0)}\u8d1d\u58f3`);
    coins.dataset.androidId = 'com.shanbay.sentence:id/tv_coins';
    const poor = el('small', 'store-expansion-poor', '\u4f59\u989d\u4e0d\u8db3');
    poor.dataset.androidId = 'com.shanbay.sentence:id/tv_tip_poor';
    poor.hidden = Number(pack.coins || 0) <= expansionPackBalance;
    copy.append(coins, poor);
    const status = el('img', 'store-expansion-select');
    status.dataset.androidId = 'com.shanbay.sentence:id/iv_select_status';
    status.src = '/apk-resources/res/drawable-xxhdpi/biz_words_widget_icon_unselected.webp';
    status.alt = '';
    row.append(goods, copy, status);
    row.addEventListener('click', () => {
      if (Number(pack.coins || 0) > expansionPackBalance) return;
      selectedExpansionPackId = pack.id || '';
      renderExpansionPackSelection();
    });
    expansionList.append(row);
  });
  const first = expansionPackData[0];
  selectedExpansionPackId = first && Number(first.coins || 0) <= expansionPackBalance ? (first.id || '') : '';
  renderExpansionPackSelection();
  expansionDialog.hidden = false;
}

async function showExpansionPackDialog() {
  const request = ++expansionPackRequest;
  expansionPackData = [];
  selectedExpansionPackId = '';
  expansionBalance.textContent = '';
  expansionList.replaceChildren();
  expansionPay.disabled = true;
  expansionDialog.hidden = true;
  expansionOverlay.hidden = false;
  try {
    const [packs, account] = await Promise.all([
      ShanbayApi.get('/wordsapp/material_book_expansion_packs'),
      ShanbayApi.get('/oc/coins/user_accounts'),
    ]);
    if (request !== expansionPackRequest) return;
    window.clearTimeout(toastTimer);
    toast.classList.remove('is-visible');
    renderExpansionPacks(packs?.objects || [], account?.balance);
  } catch (error) {
    if (request !== expansionPackRequest) return;
    closeExpansionPackDialog();
    showToast('\u83b7\u53d6\u5546\u54c1\u6570\u636e\u5931\u8d25');
  }
}

async function selectBook(book) {
  if (!book?.id || selectionInProgress) return;
  selectionInProgress = true;
  selectedBook = book;
  void 0;
  try {
    const fissionActivity = matchingBookActivity(book.id);
    if (fissionActivity && await selectBookFission(book, fissionActivity)) return;
    const desk = await ShanbayApi.get('/wordsapp/user_desk');
    const total = Number(desk?.user_material_books_total || 0);
    const capacity = Number(desk?.capacity || 0);
    let userBook = null;
    try {
      userBook = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(book.id)}`);
    } catch (error) {
      if (error.status !== 404) throw error;
    }
    if (userBook) {
      if (capacity && total > capacity) {
        await showExpansionPackDialog();
        return;
      }
      openBookTask(book);
      return;
    }
    if (capacity && total >= capacity) {
      await showExpansionPackDialog();
      return;
    }
    if (Number(book.coins || 0) > 0) {
      try {
        await ShanbayApi.get(`/wordsapp/material_books/${encodeURIComponent(book.id)}/paid_log`);
        openBookTask(book);
      } catch (error) {
        if (error.status !== 404) throw error;
        await showBookPayDialog(book);
      }
      return;
    }
    openBookTask(book);
  } catch (error) {
    void 0;
  } finally {
    selectionInProgress = false;
  }
}

async function runSearch() {
  const query = searchInput.value.trim();
  if (controllerOptions.pokedexMode) {
    searchResults.replaceChildren();
    if (!query) {
      searchResults.append(el('div', 'store-empty', '输入图鉴名称开始搜索'));
      return;
    }
    const needleText = query.toLowerCase();
    const matches = (pokedexCatalog?.categories || []).filter((category) => `${category.name} ${category.definition} ${category.code}`.toLowerCase().includes(needleText));
    if (!matches.length) searchResults.append(el('div', 'store-empty', '没有找到匹配的图鉴'));
    else matches.forEach((category) => searchResults.append(pokedexCategoryRow(category)));
    return;
  }
  window.clearTimeout(searchTimer);
  searchResults.replaceChildren();
  if (!query) {
    searchResults.append(el('div', 'store-empty', '输入单词书名称开始搜索'));
    return;
  }
  searchResults.append(el('div', 'store-loading', '搜索中…'));
  try {
    const payload = await ShanbayApi.get('/wordsapp/material_books/search', { q: query });
    searchResults.replaceChildren();
    const books = (payload?.objects || []).filter((book) => !String(book?.id || '').startsWith('customBook'));
    if (!books.length) {
      searchResults.append(el('div', 'store-empty', '没有找到匹配的单词书'));
      return;
    }
    books.forEach((book) => searchResults.append(bookRow(book, 'search')));
    ShanbayApi.markSource('api');
  } catch (error) {
    searchResults.replaceChildren(el('div', 'store-empty', `搜索失败：${error.message}`));
    ShanbayApi.markSource('unavailable', { reason: error.message });
  }
}

async function boot() {
  ShanbayApi.markSource('loading');
  if (controllerOptions.pokedexMode) {
    const catalog = await ShanbayApi.get('/pokedex/catalog');
    pokedexCatalog = catalog;
    pokedexBookId = String(catalog?.book?.id || '');
    pokedexBookIcon = String(catalog?.book?.icon_url || '');
    tabs = (catalog?.groups || []).map((group) => {
      const groupCategories = (catalog?.categories || []).filter((category) => category.group_key === group.key);
      const methods = [...new Set(groupCategories.map((category) => category.method))];
      return {
        id: group.key,
        name: group.name,
        tags: methods.map((method) => ({ id: `${group.key}:${method}`, name: method })),
      };
    });
    activeTab = tabs[0] || null;
    activeTag = activeTab?.tags?.[0] || null;
    renderTabs();
    await loadPokedexCategories();
    bookList.dataset.pokedexBookId = pokedexBookId;
    bookList.dataset.pokedexBookName = catalog?.book?.name || '';
    bookList.dataset.pokedexWords = String(catalog?.stats?.words || 0);
    bookList.dataset.pokedexCategories = String(catalog?.categories?.length || 0);
    ShanbayApi.markSource('api');
    return;
  }
  const [tabPayload, current] = await Promise.all([
    ShanbayApi.get('/wordslearning/book_tabs'),
    ShanbayApi.get('/wordsapp/user_material_books/current').catch(() => null),
  ]);
  tabs = tabPayload?.objects || [];
  const currentBook = current?.materialbook || {};
  const requestedTab = requestedTagId
    ? tabs.find((tab) => (tab.tags || []).some((tag) => tag.id === requestedTagId))
    : null;
  const requestedTag = requestedTab?.tags?.find((tag) => tag.id === requestedTagId);
  activeTab = requestedTab || tabs.find((tab) => tab.id === currentBook.tab_ids?.[0]) || tabs[0] || null;
  activeTag = requestedTag || activeTab?.tags?.find((tag) => tag.id === currentBook.tag_ids?.[0]) || activeTab?.tags?.[0] || null;
  renderTabs();
  await loadBooks();
  ShanbayApi.markSource('api');
}

function endTabDrag(event) {
  if (!tabDrag || event.pointerId !== tabDrag.pointerId) return;
  if (tabDrag.moved) suppressTabClick = true;
  tabDrag = null;
  tabsElement.classList.remove('is-dragging');
  try { tabsElement.releasePointerCapture(event.pointerId); } catch {}
  window.setTimeout(() => { suppressTabClick = false; }, 0);
}
tabsElement.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  tabDrag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startScrollLeft: tabsElement.scrollLeft,
    moved: false,
  };
  tabsElement.classList.add('is-dragging');
});
tabsElement.addEventListener('pointermove', (event) => {
  if (!tabDrag || event.pointerId !== tabDrag.pointerId) return;
  const delta = event.clientX - tabDrag.startX;
  if (!tabDrag.moved && Math.abs(delta) > 4) {
    tabDrag.moved = true;
    try { tabsElement.setPointerCapture(event.pointerId); } catch {}
  }
  if (!tabDrag.moved) return;
  event.preventDefault();
  tabsElement.scrollLeft = tabDrag.startScrollLeft - delta;
});
tabsElement.addEventListener('pointerup', endTabDrag);
tabsElement.addEventListener('pointercancel', endTabDrag);
tabsElement.addEventListener('click', (event) => {
  if (!suppressTabClick) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

moreButton.addEventListener('click', () => {
  const opening = tagOverlay.hidden;
  if (opening) renderTagOverlay();
  tagOverlay.hidden = !opening;
  moreButton.setAttribute('aria-expanded', String(opening));
});
document.querySelector('#tagBackdrop').addEventListener('click', () => {
  tagOverlay.hidden = true;
  moreButton.setAttribute('aria-expanded', 'false');
});
document.querySelector('#storeSearchEntry').addEventListener('click', () => {
  searchOverlay.hidden = false;
  searchInput.value = '';
  searchResults.replaceChildren(el('div', 'store-empty', '输入单词书名称开始搜索'));
  searchInput.focus();
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !searchOverlay.hidden) searchOverlay.hidden = true;
});
searchInput.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(runSearch, 280);
});
document.querySelector('#detailBackdrop').addEventListener('click', () => {
  detailOverlay.hidden = true;
});
document.querySelector('#expansionPackBackdrop').addEventListener('click', closeExpansionPackDialog);
expansionCharge.addEventListener('click', () => {
  void 0;
});
expansionPay.addEventListener('click', () => {
  if (!selectedExpansionPackId) return;
  void 0;
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !expansionOverlay.hidden) closeExpansionPackDialog();
});
detailCharge.addEventListener('click', () => {
  void 0;
});
document.querySelector('#detailAction').addEventListener('click', () => {
  if (controllerOptions.pokedexMode) {
    detailOverlay.hidden = true;
    void openPokedexCategoryWords();
    return;
  }
  void 0;
});
boot().catch((error) => {
  ShanbayApi.markSource('unavailable', { reason: error.message });
  bookList.replaceChildren(el('div', 'store-empty', `单词书页面加载失败：${error.message}`));
});

  return () => {
    environment.cleanup();
  };
}
