// Generated from the reverse-engineered book-detail.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface BookDetailControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountBookDetailController(root: HTMLElement, controllerOptions: BookDetailControllerOptions): () => void {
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

const BOOK_STORAGE_KEY = 'shanbei:book-plan-preview-book';
const PAGE_SIZE = 10;
const MAX_WORDS = 50;
const list = document.querySelector('#bookDetailList');
const matchedTags = document.querySelector('#matchedTags');
const tag1Container = document.querySelector('#tag1Container');
const tag2Container = document.querySelector('#tag2Container');
const tag1Name = document.querySelector('#tag1Name');
const tag2Name = document.querySelector('#tag2Name');
const toast = document.querySelector('#bookDetailToast');
const app = document.querySelector('#bookDetailApp');
let book = null;
let nextPage = 1;
let total = 0;
let rows = [];
let loading = false;
let noMore = false;
let toastTimer = 0;

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function decodePayload(payload) {
  if (payload?.data && window.bays4?.d) {
    try { return JSON.parse(window.bays4.d(payload.data)); } catch {}
  }
  return payload;
}

function readStoredBook() {
  try {
    const value = JSON.parse(sessionStorage.getItem(BOOK_STORAGE_KEY) || 'null');
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

async function resolveBook() {
  const stored = readStoredBook();
  if (stored?.id || stored?.materialbook_id) return stored;
  const requestedId = new URLSearchParams(location.search).get('book_id') || '';
  if (!requestedId) throw new Error('\u7f3a\u5c11\u5355\u8bcd\u4e66 id');
  const payload = await ShanbayApi.getAll('/wordsapp/material_books', { ipp: 50 });
  const found = (payload?.objects || []).find((item) => String(item.id || '') === requestedId);
  if (!found) throw new Error(`\u672a\u627e\u5230\u5355\u8bcd\u4e66 ${requestedId}`);
  return found;
}

async function loadDictionaryTitle() {
  const dictionaryId = String(book?.dictionary_id || book?.dictionaryId || '');
  if (!dictionaryId || dictionaryId === 'eeyvu') return '';
  try {
    const payload = await ShanbayApi.get(`/abc/dictionaries/${encodeURIComponent(dictionaryId)}`);
    return String(payload?.title_cn || payload?.titleCn || payload?.title || '');
  } catch {
    return '';
  }
}

function renderMatchedTags(dictionaryTitle) {
  const extName = String(book?.ext_example_name || '\u771f\u9898\u4f8b\u53e5');
  const useExtExample = book?.use_ext_example !== false;
  tag1Name.textContent = extName;
  tag1Container.hidden = !useExtExample;
  const showDictionary = Boolean(dictionaryTitle);
  tag2Container.hidden = !showDictionary;
  if (showDictionary) tag2Name.textContent = dictionaryTitle;
  matchedTags.hidden = !useExtExample && !showDictionary;
  app.dataset.useExtExample = String(useExtExample);
  app.dataset.dictionaryId = String(book?.dictionary_id || book?.dictionaryId || '');
}

function audioUrlFor(item) {
  const sense = item?.senses?.[0] || {};
  const sound = item?.sound || sense.sound || {};
  return (sound.audio_us_urls || [])[0]
    || (sound.audio_uk_urls || [])[0]
    || sound.audio_def_cn_url
    || '';
}

function mapWord(item) {
  const sense = item?.senses?.[0] || {};
  const sound = item?.sound || sense.sound || {};
  return {
    vocabularyId: String(item?.vocabulary_id || item?.id || ''),
    word: String(item?.word || ''),
    ipa: String(sound.ipa_us || sound.ipa_uk || ''),
    pos: String(sense.pos || ''),
    definitionCn: String(sense.definition_cn || sense.definition_en_v2 || sense.definition_en || ''),
    audioUrl: audioUrlFor(item),
  };
}

function renderWord(item) {
  const row = element('article', 'book-detail-word');
  row.dataset.word = item.word;
  row.dataset.vocabularyId = item.vocabularyId;
  row.tabIndex = 0;
  const main = element('div', 'book-detail-word__main');
  main.append(
    element('strong', 'book-detail-word__word', item.word),
    element('span', 'book-detail-word__ipa', item.ipa),
  );
  const sense = element('p', 'book-detail-word__sense');
  if (item.pos) {
    const pos = element('b', '', `${item.pos} `);
    sense.append(pos);
  }
  sense.append(document.createTextNode(item.definitionCn));
  const audio = element('button', 'book-detail-word__audio');
  audio.type = 'button';
  audio.dataset.androidId = 'com.shanbay.sentence:id/iv_sound';
  audio.setAttribute('aria-label', '\u5355\u8bcd\u53d1\u97f3');
  const icon = element('img');
  icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_media_icon_audio_2.webp';
  icon.alt = '';
  audio.append(icon);
  audio.disabled = !item.audioUrl;
  audio.addEventListener('click', async (event) => {
    event.stopPropagation();
    if (!item.audioUrl) return;
    try {
      await new Audio(item.audioUrl).play();
    } catch {
      void 0;
    }
  });
  const open = () => {
    location.href = `./search.html?q=${encodeURIComponent(item.word)}&vocab_id=${encodeURIComponent(item.vocabularyId)}&from=book-detail`;
  };
  row.addEventListener('click', open);
  row.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });
  row.append(main, sense, audio);
  return row;
}

function appendRows(items) {
  const mapped = items.map(mapWord).filter((item) => item.word && item.vocabularyId);
  rows.push(...mapped);
  list.append(...mapped.map(renderWord));
}

async function loadNextPage() {
  if (loading || noMore || !book) return;
  loading = true;
  const bookId = String(book.id || book.materialbook_id || '');
  try {
    const payload = await ShanbayApi.get(`/wordsapp/material_books/${encodeURIComponent(bookId)}/item_list`, {
      ipp: PAGE_SIZE,
      page: nextPage,
    });
    const decoded = decodePayload(payload);
    const objects = Array.isArray(decoded?.objects) ? decoded.objects : [];
    total = Number(decoded?.total || total || objects.length);
    const remaining = Math.max(0, MAX_WORDS - rows.length);
    appendRows(objects.slice(0, remaining));
    nextPage += 1;
    noMore = objects.length === 0 || rows.length >= Math.min(total, MAX_WORDS);
    app.dataset.loadedCount = String(rows.length);
    app.dataset.total = String(total);
    if (!rows.length) {
      list.replaceChildren(element('div', 'book-detail-state', '\u8fd9\u672c\u5355\u8bcd\u4e66\u6682\u65e0\u8bcd\u6761'));
    }
    ShanbayApi.markSource('api');
  } catch (error) {
    noMore = true;
    if (!rows.length) list.replaceChildren(element('div', 'book-detail-state', `\u5355\u8bcd\u8868\u52a0\u8f7d\u5931\u8d25\uff1a${error.message}`));
    else void 0;
    ShanbayApi.markSource('unavailable', { reason: error.message });
  } finally {
    loading = false;
    if (!noMore && list.scrollHeight <= list.clientHeight + 80) loadNextPage();
  }
}

async function boot() {
  ShanbayApi.markSource('loading');
  try {
    book = await resolveBook();
    if (!book.id) book.id = book.materialbook_id;
    const dictionaryTitle = await loadDictionaryTitle();
    renderMatchedTags(dictionaryTitle);
    list.replaceChildren();
    await loadNextPage();
  } catch (error) {
    list.replaceChildren(element('div', 'book-detail-state', `\u5355\u8bcd\u4e66\u9884\u89c8\u52a0\u8f7d\u5931\u8d25\uff1a${error.message}`));
    ShanbayApi.markSource('unavailable', { reason: error.message });
  }
}

list.addEventListener('scroll', () => {
  if (list.scrollTop + list.clientHeight >= list.scrollHeight - 120) loadNextPage();
}, { passive: true });

document.querySelector('#bookDetailBack').addEventListener('click', () => {
  if (history.length > 1) history.back();
  else location.href = './book-plan.html';
});

boot();
  return () => {
    environment.cleanup();
  };
}
