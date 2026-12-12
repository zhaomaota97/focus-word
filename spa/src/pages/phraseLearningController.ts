// Generated from the reverse-engineered phrase-learning.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhraseLearningControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhraseLearningController(root: HTMLElement, controllerOptions: PhraseLearningControllerOptions): () => void {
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

const toast = document.querySelector('#phraseHomeToast');
const unitsOverlay = document.querySelector('#unitsOverlay');
const unitsList = document.querySelector('#unitsList');
const switchOverlay = document.querySelector('#switchOverlay');
const switchTabs = document.querySelector('#switchTabs');
const switchList = document.querySelector('#switchList');
let timer = 0;
let activeBook = null;
let activeRecord = null;
let unitsLoadedFor = '';
let currentBookId = '';
let switchTab = 'mine';
let userPhraseBooks = [];
let phraseCatalog = [];
let switchLoading = false;
let switchingBookId = '';

function show(message) {
  clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function resetLearningBook() {
  const title = document.querySelector('.learning-book h2');
  const paragraphs = [...document.querySelectorAll('.learning-book p')];
  const section = document.querySelector('.recommend-section');
  if (title) title.textContent = '--';
  paragraphs.forEach((paragraph) => { paragraph.textContent = '--'; });
  if (section) section.innerHTML = '<p>\u6b63\u5728\u8bfb\u53d6\u77ed\u8bed\u6570\u636e\u2026</p>';
}

function setLearningBook(book, record, current) {
  activeBook = book;
  activeRecord = record;
  currentBookId = String(book?.id || current?.phrase_book_id || '');
  const cover = document.querySelector('.learning-book img');
  const title = document.querySelector('.learning-book h2');
  const paragraphs = [...document.querySelectorAll('.learning-book p')];
  const start = document.querySelector('.learning-book > div > a');
  if (book.icon_url) cover?.setAttribute('src', book.icon_url);
  if (book.name && title) title.textContent = book.name;
  const units = book.unit_ids || [];
  const learned = record?.unit_ids || [];
  if (paragraphs[0]) paragraphs[0].textContent = `\u8fdb\u5ea6 ${learned.length}/${units.length} \u5355\u5143`;
  if (paragraphs[1] && current?.finished_count !== undefined) paragraphs[1].textContent = `\u5df2\u5b66 ${current.finished_count} \u77ed\u8bed`;
  const nextUnit = units.find((unitId) => !learned.includes(unitId));
  if (start && book.id) {
    start.href = `./phrase-learning-task.html?book=${encodeURIComponent(book.id)}${nextUnit ? `&unit=${encodeURIComponent(nextUnit)}` : ''}`;
  }
}

function renderRecommendations(payload) {
  const section = document.querySelector('.recommend-section');
  if (!section) return;
  const rows = payload?.user_phrase_words || [];
  if (!rows.length) {
    section.innerHTML = '<div class="recommend-title"><strong>\u4eca\u65e5\u77ed\u8bed\u63a8\u8350</strong><span>\u63a5\u53e3\u5df2\u8fd4\u56de</span></div><p>\u5f53\u524d\u6ca1\u6709\u53ef\u5c55\u793a\u7684\u5173\u8054\u77ed\u8bed\u3002</p>';
    return;
  }
  section.innerHTML = `<div class="recommend-title"><strong>\u4eca\u65e5\u77ed\u8bed\u63a8\u8350</strong><span>\u57fa\u4e8e\u5df2\u80cc\u5355\u8bcd</span></div><p>\u57fa\u4e8e\u4f60\u7684\u5df2\u80cc\u5355\u8bcd\uff0c\u4e3a\u4f60\u63a8\u8350\u5173\u8054\u77ed\u8bed\u5b66\u4e60</p>${rows.slice(0, 3).map((row) => `<article><h3>${row.content}${(row.tags || []).map((tag) => `<em>${tag}</em>`).join('')}</h3><div><span>\u5173\u8054\u77ed\u8bed</span>${(row.phrases || []).slice(0, 4).map((phrase) => `<b>${phrase.content}</b>`).join('')}</div></article>`).join('')}`;
}

function closeUnits() {
  unitsOverlay.hidden = true;
}

function renderUnits(units) {
  unitsList.replaceChildren();
  if (!units.length) {
    const empty = document.createElement('p');
    empty.className = 'phrase-units-state';
    empty.textContent = '暂无可显示单元';
    unitsList.append(empty);
    return;
  }
  const learned = new Set(activeRecord?.unit_ids || []);
  units.forEach((unit) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `phrase-unit-row${learned.has(unit.id) ? ' is-learned' : ''}`;
    const name = document.createElement('strong');
    name.textContent = unit.name || unit.id;
    const status = document.createElement('span');
    status.textContent = learned.has(unit.id) ? '已学习' : '去学习';
    row.append(name, status);
    row.addEventListener('click', () => {
      location.href = `./phrase-learning-task.html?book=${encodeURIComponent(activeBook?.id || '')}&unit=${encodeURIComponent(unit.id)}`;
    });
    unitsList.append(row);
  });
}

async function openUnits() {
  if (!activeBook?.id) {
    void 0;
    return;
  }
  unitsOverlay.hidden = false;
  if (unitsLoadedFor === activeBook.id) return;
  unitsList.innerHTML = '<p class="phrase-units-state">正在读取单元…</p>';
  try {
    const unitIds = activeBook.unit_ids || [];
    const payload = await ShanbayApi.get(`/wordslearning/phrase/books/${encodeURIComponent(activeBook.id)}/units`, { unit_ids: unitIds.join(',') });
    const units = Array.isArray(payload?.units) ? payload.units : [];
    unitsLoadedFor = activeBook.id;
    renderUnits(units);
  } catch (error) {
    unitsList.innerHTML = `<p class="phrase-units-state">单元读取失败：${error.message}</p>`;
  }
}
async function loadLive() {
  ShanbayApi.markSource('loading');
  resetLearningBook();
  const current = await ShanbayApi.get('/wordslearning/phrase/user_books/current');
  const book = current.phrase_book || {};
  const bookId = book.id || current.phrase_book_id;
  const record = bookId
    ? await ShanbayApi.get(`/wordslearning/phrase/user_books/${encodeURIComponent(bookId)}/learning/record`)
    : null;
  setLearningBook(book, record, current);
  try {
    const recommendations = await ShanbayApi.get('/apollo/phrase/user_phrase_words');
    renderRecommendations(recommendations);
  } catch (error) {
    console.warn('phrase recommendations unavailable', error.status || error.message);
    const section = document.querySelector('.recommend-section');
    if (section) section.innerHTML = '<div class="recommend-title"><strong>\u4eca\u65e5\u77ed\u8bed\u63a8\u8350</strong><span>\u63a5\u53e3\u672a\u8fd4\u56de</span></div><p>\u63a8\u8350\u63a5\u53e3\u5f53\u524d\u8fd4\u56de\uff1a\u6570\u636e\u672a\u51c6\u5907\u597d\u3002</p>';
  }
  ShanbayApi.markSource('api');
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderSwitchTabs() {
  switchTabs.querySelectorAll('[data-switch-tab]').forEach((button) => {
    button.dataset.active = String(button.dataset.switchTab === switchTab);
  });
}

function userBookRow(item) {
  const book = item?.phrase_book || {};
  const bookId = String(item?.phrase_book_id || book.id || '');
  const row = el('article', 'phrase-switch-book');
  row.dataset.bookId = bookId;
  const cover = el('img', 'phrase-switch-cover');
  cover.src = book.icon_url || '/apk-resources/res/drawable-xxhdpi/biz_words_study_tab_phrase.webp';
  cover.alt = book.name || '';
  const info = el('div', 'phrase-switch-info');
  info.append(el('h3', '', book.name || '--'));
  if (book.description) info.append(el('p', '', book.description));
  info.append(el('span', '', `${(book.unit_ids || []).length} \u5355\u5143 | ${book.total_count || 0} \u77ed\u8bed`));
  const action = el('div', 'phrase-switch-action');
  action.append(el('span', '', bookId === currentBookId ? '\u5f53\u524d\u5b66\u4e60' : ''));
  const button = el('button', '', '');
  if (bookId === currentBookId) {
    button.textContent = '\u6b63\u5728\u5b66\u4e60';
    button.disabled = true;
  } else {
    button.textContent = switchingBookId === bookId ? '\u5207\u6362\u4e2d\u2026' : '\u5b66\u4e60\u6b64\u4e66';
    button.disabled = Boolean(switchingBookId);
    button.addEventListener('click', () => switchPhraseBook(bookId));
  }
  action.append(button);
  info.append(action);
  row.append(cover, info);
  return row;
}

function catalogBookRow(book) {
  const bookId = String(book?.id || '');
  const added = userPhraseBooks.some((item) => String(item.phrase_book_id || item.phrase_book?.id || '') === bookId);
  const row = el('article', 'phrase-switch-book');
  row.dataset.bookId = bookId;
  const cover = el('img', 'phrase-switch-cover');
  cover.src = book.icon_url || '/apk-resources/res/drawable-xxhdpi/biz_words_study_tab_phrase.webp';
  cover.alt = book.name || '';
  const info = el('div', 'phrase-switch-info');
  info.append(el('h3', '', book.name || '--'));
  info.append(el('p', '', book.description || ''));
  info.append(el('span', '', `${(book.unit_ids || []).length} \u5355\u5143 | ${book.total_count || 0} \u77ed\u8bed`));
  const action = el('div', 'phrase-switch-action');
  if (added) {
    const button = el('button', '', '\u5df2\u6dfb\u52a0');
    button.disabled = true;
    action.append(button);
  } else {
    action.append(el('span', 'phrase-switch-price', Number(book.coins || 0) === 0 ? '\u9650\u65f6\u514d\u8d39' : `${Number(book.coins || 0)}\u8d1d\u58f3`));
  }
  info.append(action);
  row.append(cover, info);
  return row;
}

function renderSwitchList() {
  renderSwitchTabs();
  if (switchLoading) {
    switchList.replaceChildren(el('p', 'phrase-switch-state', '\u6b63\u5728\u8bfb\u53d6\u77ed\u8bed\u4e66\u2026'));
    return;
  }
  if (switchTab === 'mine') {
    if (!userPhraseBooks.length) {
      const empty = el('div', 'phrase-switch-empty');
      const image = el('img');
      image.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_tab_phrase.webp';
      image.alt = '';
      empty.append(image, el('strong', '', '\u6ca1\u6709\u6b63\u5728\u5b66\u4e60\u7684\u77ed\u8bed\u4e66'), el('span', '', '\u9009\u62e9\u4e00\u672c\u77ed\u8bed\u4e66\u5f00\u59cb\u5b66\u4e60\u5427'));
      const go = el('button', '', '\u53bb\u9009\u4e66');
      go.addEventListener('click', () => { switchTab = 'store'; renderSwitchList(); });
      empty.append(go);
      switchList.replaceChildren(empty);
      return;
    }
    switchList.replaceChildren(...userPhraseBooks.map(userBookRow));
    return;
  }
  if (!phraseCatalog.length) {
    switchList.replaceChildren(el('p', 'phrase-switch-state', '\u6682\u65e0\u53ef\u663e\u793a\u7684\u77ed\u8bed\u4e66'));
    return;
  }
  switchList.replaceChildren(...phraseCatalog.map(catalogBookRow));
}

async function loadSwitchBooks() {
  switchLoading = true;
  renderSwitchList();
  try {
    const [mine, catalog] = await Promise.all([
      ShanbayApi.get('/wordslearning/phrase/user_books'),
      ShanbayApi.get('/wordslearning/phrase/books', { page: 1, ipp: 20 }),
    ]);
    userPhraseBooks = Array.isArray(mine?.objects) ? mine.objects : [];
    phraseCatalog = Array.isArray(catalog?.objects) ? catalog.objects : [];
    ShanbayApi.markSource('api');
  } catch (error) {
    switchList.replaceChildren(el('p', 'phrase-switch-state', `\u77ed\u8bed\u4e66\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`));
    void 0;
    return;
  } finally {
    switchLoading = false;
  }
  renderSwitchList();
}

async function openSwitch() {
  switchOverlay.hidden = false;
  switchTab = 'mine';
  renderSwitchList();
  await loadSwitchBooks();
}

function closeSwitch() {
  switchOverlay.hidden = true;
}

async function switchPhraseBook(bookId) {
  if (!bookId || switchingBookId || bookId === currentBookId) return;
  switchingBookId = bookId;
  renderSwitchList();
  try {
    await ShanbayApi.request('/wordslearning/phrase/user_books/current', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ phrase_book_id: bookId }),
    });
    currentBookId = bookId;
    unitsLoadedFor = '';
    closeSwitch();
    show('\u5207\u6362\u6210\u529f');
    await loadLive();
  } catch (error) {
    void 0;
  } finally {
    switchingBookId = '';
    if (!switchOverlay.hidden) renderSwitchList();
  }
}

document.querySelector('#switchBook').addEventListener('click', openSwitch);
switchTabs.addEventListener('click', (event) => {
  const button = event.target.closest('[data-switch-tab]');
  if (!button) return;
  switchTab = button.dataset.switchTab === 'store' ? 'store' : 'mine';
  renderSwitchList();
});
document.querySelector('#switchBackdrop').addEventListener('click', closeSwitch);
document.querySelector('#switchClose').addEventListener('click', closeSwitch);
document.querySelector('#allUnits').addEventListener('click', openUnits);
document.querySelector('#unitsBackdrop').addEventListener('click', closeUnits);
document.querySelector('#unitsClose').addEventListener('click', closeUnits);
document.addEventListener('keydown', (event) => { if (event.key !== 'Escape') return; if (!unitsOverlay.hidden) closeUnits(); if (!switchOverlay.hidden) closeSwitch(); });

loadLive().catch((error) => {
  ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
  console.warn('phrase home live API unavailable', error.status || error.message);
  const section = document.querySelector('.recommend-section');
  if (section) section.innerHTML = `<p>\u77ed\u8bed\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</p>`;
  void 0;
});

  return () => {
    environment.cleanup();
  };
}
