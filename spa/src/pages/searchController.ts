// Generated from the reverse-engineered search.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface SearchControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountSearchController(root: HTMLElement, controllerOptions: SearchControllerOptions): () => void {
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

const input = document.querySelector('#searchWordInput');
const resultsEl = document.querySelector('#searchResults');
const detailEl = document.querySelector('#searchDetail');
const statusEl = document.querySelector('#searchStatus');
const historyEl = document.querySelector('#searchHistory');
const historyList = document.querySelector('#searchHistoryList');
const tabGeneral = document.querySelector('#searchTabGeneral');
const tabBook = document.querySelector('#searchTabBook');
const wordTitle = document.querySelector('#wordTitle');
const wordIpa = document.querySelector('#wordIpa');
const definitionCard = document.querySelector('#definitionCard');
const exampleCard = document.querySelector('#exampleCard');
const synonymCard = document.querySelector('#synonymCard');
const rootCard = document.querySelector('#rootCard');
const affixCard = document.querySelector('#affixCard');
const collinsCard = document.querySelector('#collinsCard');
const collinsExamples = document.querySelector('#collinsExamples');
const dictShanbay = document.querySelector('#dictShanbay');
const dictCollins = document.querySelector('#dictCollins');
const phraseCard = document.querySelector('#phraseCard');
const phraseList = document.querySelector('#phraseList');
const notesCard = document.querySelector('#notesCard');
const notesList = document.querySelector('#notesList');
const aiCard = document.querySelector('#aiCard');
const aiQuestionList = document.querySelector('#aiQuestionList');
const aiAskEntry = document.querySelector('#aiAskEntry');
const detailAction = document.querySelector('#detailAction');
const wordCollectionButton = document.querySelector('#wordCollectionButton');
const wordCollectionIcon = document.querySelector('#wordCollectionIcon');
const wordCollectionLabel = document.querySelector('#wordCollectionLabel');
const searchToast = document.querySelector('#searchToast');
const searchAiAskDialog = document.querySelector('#searchAiAskDialog');
const searchAiAskQuestion = document.querySelector('#searchAiAskQuestion');
const searchAiAskAnswer = document.querySelector('#searchAiAskAnswer');
const searchAiAskSuggestions = document.querySelector('#searchAiAskSuggestions');
const searchAiAskForm = document.querySelector('#searchAiAskForm');
const searchAiAskInput = document.querySelector('#searchAiAskInput');
const searchAiAskExpand = document.querySelector('#searchAiAskExpand');
const COLLECTION_COLLECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_icon_remove_favorite.png';
const COLLECTION_UNCOLLECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_icon_add_favorite_v2.png';
const NOTE_STAR_COLLECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_study_note_icon_star_light_v2.webp';
const NOTE_STAR_UNCOLLECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_study_note_icon_star_dark_v2.webp';
const COLLECTION_BUSINESS_ID = 6;
const NOTE_FAVORITE_TYPES = new Set([1, 2, 4, 5]);
let debounceTimer = 0;
let wordAudioUrl = '';
let currentVocabularyId = '';
let currentDictionary = 'shanbay';
let collinsLoadedFor = '';
let searchMode = 'general';
let searchSeq = 0;
let detailSeq = 0;
let currentAiResult = null;
let bookIndexPromise = null;
let currentCollectionState = null;
let collectionBusy = false;
let collectionCheckToken = 0;
let toastTimer = 0;
let quickQuestionsPayload = null;
const BOOK_INDEX_CACHE_PREFIX = 'shanbay.bookIndex.v2.';
const historyKey = 'shanbei-search-history-v1';
const emptyHistory = [];

function applyNativeFontStyle() {
  try {
    const learning = JSON.parse(localStorage.getItem('shanbay.learningSettings.v1') || '{}');
    document.body.dataset.nativeFontStyle = learning.fontStyle === 'exam' ? 'exam' : 'default';
  } catch {
    document.body.dataset.nativeFontStyle = 'default';
  }
}
applyNativeFontStyle();

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function getSearchHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(historyKey) || 'null');
    return Array.isArray(value) ? value : emptyHistory;
  } catch {
    return emptyHistory;
  }
}

function renderSearchHistory() {
  if (searchMode !== 'general' || input.value.trim() || !detailEl.hidden) {
    historyEl.hidden = true;
    return;
  }
  const items = getSearchHistory();
  historyEl.hidden = items.length === 0;
  historyList.replaceChildren(...items.map((item) => {
    const button = el('button', 'history-item');
    button.type = 'button';
    const word = el('strong', '', item.word);
    word.dataset.androidId = 'com.shanbay.sentence:id/item_auto_complete_word';
    const definition = el('span', '', item.definition);
    definition.dataset.androidId = 'com.shanbay.sentence:id/item_auto_complete_define';
    button.append(word, definition);
    button.addEventListener('click', () => {
      input.value = item.word;
      search(item.word).then(() => document.querySelector('.result-item')?.click());
    });
    return button;
  }));
}

function recordSearchHistory(word, definition) {
  if (!word) return;
  const items = getSearchHistory().filter((item) => item.word !== word);
  items.unshift({ word, definition: definition || '' });
  localStorage.setItem(historyKey, JSON.stringify(items.slice(0, 10)));
}

function showStatus(text, error = false) {
  detailSeq += 1;
  resetWordApplets();
  detailEl.hidden = true;
  resultsEl.hidden = true;
  statusEl.hidden = false;
  statusEl.className = error ? 'search-status search-error' : 'search-status';
  statusEl.textContent = text;
}

async function apiPost(path, body) {
  const response = await fetch(`/shanbay-api/${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!response.ok) throw new Error(data?.msg || data?.message || `HTTP ${response.status}`);
  return data;
}

async function api(path, options = {}) {
  const response = await fetch(`/shanbay-api/${path}`, {
    cache: 'no-store',
    credentials: 'same-origin',
    ...options,
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch {}
  }
  if (!response.ok) {
    throw new Error(data?.msg || data?.message || `${response.status} ${path}`);
  }
  return data;
}

async function apiCdn(path) {
  const data = await api(path);
  if (!Array.isArray(data?.cdn_urls) || !data.cdn_urls.length) return data;
  const response = await fetch(`/cdn-proxy?url=${encodeURIComponent(data.cdn_urls[0])}`);
  if (!response.ok) throw new Error(`${response.status} cdn-proxy`);
  return response.json();
}

function decodeApiPayload(payload) {
  if (payload?.data && window.ShanbayDecode) {
    const decoded = window.ShanbayDecode.decodeJSON(payload.data);
    if (decoded) return decoded;
  }
  return payload;
}

async function loadBookIndex() {
  if (bookIndexPromise) return bookIndexPromise;
  bookIndexPromise = (async () => {
    const current = await api('wordsapp/user_material_books/current');
    const book = current?.materialbook || {};
    const bookId = current?.materialbook_id || book.id;
    if (!bookId) throw new Error('\u5f53\u524d\u8bcd\u4e66\u7f3a\u5c11 id');
    const total = Number(book.total_count || current?.total_count || 0);
    const version = String(current?.updated_at || book.updated_at || total);
    const cacheKey = `${BOOK_INDEX_CACHE_PREFIX}${bookId}.${version}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (Array.isArray(cached?.words) && Number(cached.total) === total) return cached;
    } catch {}

    const size = 50;
    const path = (page) => `wordsapp/material_books/${encodeURIComponent(bookId)}/item_list?page=${page}&ipp=${size}`;
    const first = decodeApiPayload(await api(path(1)));
    const indexTotal = Number(first?.total || total);
    const pageCount = Math.ceil(indexTotal / size);
    const rows = [...(first?.objects || [])];
    let page = 2;
    while (page <= pageCount) {
      const batch = [];
      for (let next = page; next < page + 4 && next <= pageCount; next += 1) batch.push(next);
      const payloads = await Promise.all(batch.map((next) => api(path(next))));
      payloads.forEach((payload) => rows.push(...(decodeApiPayload(payload)?.objects || [])));
      page += batch.length;
    }
    const words = rows.map((item) => {
      const sense = item?.senses?.[0] || {};
      return {
        word: item?.word || '',
        vocabularyId: item?.vocabulary_id || item?.id || '',
        pos: sense.pos || '',
        definitionCn: sense.definition_cn || '',
      };
    }).filter((item) => item.word && item.vocabularyId);
    const index = { bookId, bookName: book.name || '', total: indexTotal, words };
    try { localStorage.setItem(cacheKey, JSON.stringify(index)); } catch {}
    return index;
  })().catch((error) => {
    bookIndexPromise = null;
    throw error;
  });
  return bookIndexPromise;
}

async function searchBook(query, seq) {
  showStatus('\u6b63\u5728\u8bfb\u53d6\u5f53\u524d\u8bcd\u4e66\u7d22\u5f15\u2026');
  const index = await loadBookIndex();
  if (seq !== searchSeq) return;
  const needle = query.trim().toLowerCase();
  const matches = index.words
    .map((item) => ({
      ...item,
      score: item.word.toLowerCase() === needle ? 0
        : item.word.toLowerCase().startsWith(needle) ? 1
          : item.word.toLowerCase().includes(needle) ? 2
            : String(item.definitionCn || '').includes(query.trim()) ? 3 : 99,
    }))
    .filter((item) => item.score < 99)
    .sort((a, b) => a.score - b.score || a.word.localeCompare(b.word))
    .slice(0, 50)
    .map(({ score, ...item }) => item);
  if (!matches.length) {
    resultsEl.hidden = true;
    showStatus(`\u5f53\u524d\u8bcd\u4e66\u4e2d\u6ca1\u6709\u4e0e\u201c${query.trim()}\u201d\u5339\u914d\u7684\u5355\u8bcd`);
  } else {
    renderResults(matches);
  }
  ShanbayApi.markSource('api', { scope: 'book-search', cache: 'live-book-index' });
}

function renderResults(results) {
  resultsEl.replaceChildren(...results.map((item) => {
    const button = el('button', 'result-item');
    button.type = 'button';
    button.append(el('strong', '', item.word), el('span', '', item.pos || ''), el('small', '', item.definitionCn || ''));
    button.addEventListener('click', async () => {
      recordSearchHistory(item.word, item.definitionCn || item.senses?.[0]?.definition_cn || '');
      let vocabularyId = item.vocabularyId;
      if (!vocabularyId) {
        const local = await localSearch(item.word).catch(() => []);
        vocabularyId = local[0]?.vocabularyId || '';
      }
      if (vocabularyId) {
        loadWord(vocabularyId);
      } else if (item.aiResult) {
        openAiDetail(item);
      } else {
        showStatus('\u8be5\u8bcd\u672a\u5339\u914d\u5230\u53ef\u52a0\u8f7d\u7684\u8bcd\u6761', true);
      }
    });
    return button;
  }));
  resultsEl.hidden = results.length === 0;
  statusEl.hidden = results.length !== 0;
  if (results.length === 0) showStatus('\u6ca1\u6709\u627e\u5230\u5339\u914d\u5355\u8bcd');
}

async function localSearch(query) {
  const response = await fetch(`/local-search?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  return data.results || [];
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function aiDefinition(result) {
  const sense = result?.sense;
  if (typeof sense === 'string') return sense;
  return sense?.sense || sense?.definition_cn || sense?.definitionCn || '';
}

async function aiSearchWord(query) {
  const submitted = await apiPost('wordsutils/ai_word/sense', { content: query });
  if (!submitted?.task_id) throw new Error('AI_MISSING_TASK_ID');
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    const result = await api(`wordsutils/ai_word/sense?task_id=${encodeURIComponent(submitted.task_id)}`);
    const status = Number(result?.status);
    if (status === 20) return result;
    if ([-99, 30, 40, 50].includes(status)) throw new Error(result?.msg || `AI status ${status}`);
    await delay(1200);
  }
  throw new Error('AI search timeout');
}

async function aiSearchExplanation(ai) {
  const submitted = await apiPost('wordsutils/ai_word/explanation', { word: ai.word, sense: ai.sense });
  if (!submitted?.task_id) throw new Error('AI_EXPLANATION_MISSING_TASK_ID');
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    const result = await api(`wordsutils/ai_word/explanation?task_id=${encodeURIComponent(submitted.task_id)}`);
    const status = Number(result?.status);
    if (status === 20) return result;
    if ([-99, 30, 40, 50].includes(status)) throw new Error(result?.msg || `AI status ${status}`);
    await delay(1200);
  }
  throw new Error('AI explanation timeout');
}

function plainAiText(value) {
  return String(value || '').replace(/<[^>]+>/g, '');
}

async function openAiDetail(item) {
  detailSeq += 1;
  currentAiResult = item.aiResult || null;
  currentVocabularyId = '';
  currentCollectionState = null;
  resetWordApplets();
  setDictionary('shanbay');
  wordTitle.textContent = item.word || '';
  wordIpa.textContent = '';
  wordAudioUrl = '';
  dictCollins.hidden = true;
  exampleCard.hidden = true;
  synonymCard.hidden = true;
  rootCard.hidden = true;
  affixCard.hidden = true;
  collinsCard.hidden = true;
  collinsExamples.hidden = true;
  definitionCard.replaceChildren(el('span', 'card-title', 'AI\u91ca\u4e49'));
  const summary = el('div', 'definition-row');
  summary.append(el('span', '', 'AI'), el('strong', '', item.definitionCn || ''));
  definitionCard.append(summary);
  const explanation = el('p', 'card-text', '\u6b63\u5728\u83b7\u53d6\u7528\u6cd5\u8bb2\u89e3\u2026');
  definitionCard.append(explanation);
  resultsEl.hidden = true;
  statusEl.hidden = true;
  detailEl.hidden = false;
  if (!currentAiResult) return;
  try {
    const result = await aiSearchExplanation(currentAiResult);
    explanation.textContent = plainAiText(result.explanation) || '\u6682\u65e0\u7528\u6cd5\u8bb2\u89e3';
    if (result.example) {
      const example = el('p', 'example-line', plainAiText(result.example));
      if (result.example_translation) example.append(el('div', 'example-translation', plainAiText(result.example_translation)));
      definitionCard.append(example);
    }
  } catch (error) {
    console.warn('AI explanation unavailable', error.message);
    explanation.replaceChildren(document.createTextNode('\u7528\u6cd5\u8bb2\u89e3\u52a0\u8f7d\u5931\u8d25\u3002'));
    const retry = el('button', 'history-clear', '\u91cd\u8bd5');
    retry.type = 'button';
    retry.addEventListener('click', () => openAiDetail(item));
    explanation.append(' ', retry);
  }
}

function mergeAiResult(ai, localResults) {
  const word = ai?.word || input.value.trim();
  const definition = aiDefinition(ai);
  const lowerWord = word.toLowerCase();
  const exact = localResults.find((item) => String(item.word || '').toLowerCase() === lowerWord);
  const primary = exact
    ? { ...exact, definitionCn: definition || exact.definitionCn, aiDefinition: definition, aiResult: ai }
    : { word, pos: 'AI', definitionCn: definition, vocabularyId: '', aiDefinition: definition, aiResult: ai };
  return [primary, ...localResults.filter((item) => String(item.word || '').toLowerCase() !== lowerWord)];
}

async function search(query) {
  if (!query.trim()) {
    detailEl.hidden = true;
    resultsEl.hidden = true;
    statusEl.hidden = true;
    renderSearchHistory();
    return;
  }
  historyEl.hidden = true;
  if (searchMode === 'book') {
    const seq = ++searchSeq;
    try {
      await searchBook(query, seq);
    } catch (error) {
      if (seq !== searchSeq) return;
      console.warn('book search live API unavailable', error.message);
      showStatus(`\u5355\u8bcd\u4e66\u5185\u641c\u5931\u8d25\uff1a${error.message}`, true);
      ShanbayApi.markSource('unavailable', { reason: error.message, scope: 'book-search' });
    }
    return;
  }
  const seq = ++searchSeq;
  let localResults = [];
  try {
    localResults = await localSearch(query);
  } catch (error) {
    console.warn('local search unavailable', error.message);
  }
  if (seq !== searchSeq) return;
  if (localResults.length) {
    renderResults(localResults);
    ShanbayApi.markSource('offline-index');
  } else {
    showStatus('\u6b63\u5728\u67e5\u8be2\u2026');
  }
  try {
    const ai = await aiSearchWord(query);
    if (seq !== searchSeq) return;
    renderResults(mergeAiResult(ai, localResults));
    ShanbayApi.markSource('api');
  } catch (error) {
    if (seq !== searchSeq) return;
    console.warn('AI word search unavailable', error.message);
    if (localResults.length) {
      renderResults(localResults);
      ShanbayApi.markSource('offline-index', { reason: error.message });
    } else {
      showStatus(`\u67e5\u8bcd\u5931\u8d25\uff1a${error.message}`, true);
      ShanbayApi.markSource('unavailable', { reason: error.message });
    }
  }
}

function escapeSearchMarkup(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderSearchVocabMarkup(value) {
  const source = String(value || '');
  const tokenPattern = /<vocab[^>]*>([\s\S]*?)<\/vocab>/gi;
  let result = '';
  let cursor = 0;
  for (const match of source.matchAll(tokenPattern)) {
    result += escapeSearchMarkup(source.slice(cursor, match.index));
    result += `<em class="word-selection-token is-vocab" data-lookup-word="${escapeSearchMarkup(match[1])}">${escapeSearchMarkup(match[1])}</em>`;
    cursor = match.index + match[0].length;
  }
  result += escapeSearchMarkup(source.slice(cursor));
  return result;
}

function renderDefinitions(senses) {
  definitionCard.replaceChildren();
  if (!senses.length) {
    definitionCard.append(el('p', 'card-text', '\u6682\u65e0\u91ca\u4e49'));
    return;
  }
  const groups = new Map();
  senses.forEach((sense) => {
    const pos = sense.pos || '';
    if (!groups.has(pos)) groups.set(pos, []);
    groups.get(pos).push(sense.definition_cn || sense.definitionCn || '');
  });
  [...groups.entries()].forEach(([pos, definitions]) => {
    const row = el('div', 'native-sense-row');
    const part = el('span', 'native-sense-row__part', pos);
    part.dataset.androidId = 'com.shanbay.sentence:id/tv_part';
    const definition = el('strong', 'native-sense-row__definition', definitions.filter(Boolean).join('\uFF1B'));
    definition.dataset.androidId = 'com.shanbay.sentence:id/item_define';
    row.append(part, definition);
    definitionCard.append(row);
  });
}

function renderExamples(examples) {
  exampleCard.replaceChildren();
  if (!examples.length) {
    exampleCard.append(el('p', 'card-text', '\u6682\u65e0\u4f8b\u53e5'));
    return;
  }
  const label = el('span', 'native-example-title');
  label.dataset.androidId = 'com.shanbay.sentence:id/iv_example_title';
  const icon = el('img');
  icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_sys_example.webp';
  icon.alt = '';
  label.append(icon);
  const list = el('div', 'native-example-list');
  list.dataset.androidId = 'com.shanbay.sentence:id/rv_sys_example';
  examples.slice(0, 3).forEach((example, index) => {
    const row = el('article', 'dictionary-example');
    const en = el('p', 'dictionary-example__en');
    en.dataset.androidId = 'com.shanbay.sentence:id/tv_example_en';
    en.innerHTML = renderSearchVocabMarkup(example.content_en || example.contentEn || '');
    const cn = el('p', 'dictionary-example__cn', example.content_cn || example.contentCn || '');
    cn.dataset.androidId = 'com.shanbay.sentence:id/tv_example_cn';
    row.append(en, cn);
    const audioUrl = example.audios?.us?.url || example.audios?.uk?.url || example.audio_us || example.audio_uk || '';
    if (audioUrl) {
      const audio = el('button', 'dictionary-example__audio');
      audio.type = 'button';
      audio.dataset.androidId = 'com.shanbay.sentence:id/iv_audio';
      audio.addEventListener('click', () => new Audio(audioUrl).play().catch(() => {}));
      const audioIcon = el('img');
      audioIcon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp';
      audioIcon.alt = '';
      audio.append(audioIcon);
      row.append(audio);
    }
    if (index === 0) row.classList.add('is-first');
    list.append(row);
  });
  exampleCard.append(label, list);
}


function renderList(card, title, values) {
  card.replaceChildren(el('span', 'card-title', title));
  card.append(el('p', 'card-text', values.length ? values.join(' \u00b7 ') : '\u6682\u65e0'));
}

function showSearchToast(message) {
  window.clearTimeout(toastTimer);
  searchToast.textContent = message;
  searchToast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => searchToast.classList.remove('is-visible'), 1800);
}

const quickAskConfig = window.ShanbayQuickAskConfig.create({
  request: (path, options) => api(path, options),
  toast: showSearchToast,
  onChange: (payload) => renderSearchQuickQuestions(payload),
});

function plainNoteText(value) {
  return String(value || '').replace(/<[^>]+>/g, '');
}

function mapNoteRows(payload) {
  return (payload?.notes || []).map((note) => ({
    id: note.id || '',
    originalId: note.original_id || note.id || '',
    collectionId: note.original_id && note.id !== note.original_id ? note.id : '',
    content: plainNoteText(note.content),
    type: Number(note.type) || 0,
    officialLabel: note.official_ext?.label || '',
    author: note.user_ext?.user_info?.nickname || '',
    mediaUrls: (note.media_v2?.images || []).map((media) => media.url).filter(Boolean),
  }));
}

function updateNoteStar(button, note) {
  const collected = Boolean(note.collectionId);
  button.dataset.collected = String(collected);
  button.setAttribute('aria-label', collected ? '取消收藏笔记' : '收藏笔记');
  const image = button.querySelector('img');
  if (image) image.src = collected ? NOTE_STAR_COLLECTED_ICON : NOTE_STAR_UNCOLLECTED_ICON;
}

function renderPhrases(payload) {
  const rows = payload?.objects?.[0]?.phrases || [];
  phraseCard.hidden = rows.length === 0;
  phraseList.replaceChildren(...rows.slice(0, 6).map((entry) => {
    const row = el('article', 'phrase-row');
    row.dataset.androidId = 'com.shanbay.sentence:id/container_phrase';
    const phrase = el('strong', '', entry.content || '');
    phrase.dataset.androidId = 'com.shanbay.sentence:id/tv_phrase';
    const definition = el('span', '', entry.senses?.[0]?.definition_cn || '');
    definition.dataset.androidId = 'com.shanbay.sentence:id/tv_phrase_translation';
    row.append(phrase, definition);
    if (entry.tags?.length) row.append(el('em', '', entry.tags[0]));
    return row;
  }));
}

function renderNotes(notes) {
  notesCard.hidden = notes.length === 0;
  notesList.replaceChildren(...notes.map((note) => {
    const entry = el('article', 'note-entry');
    entry.dataset.androidId = 'com.shanbay.sentence:id/container_note_detail';
    const row = el('div', 'note-row');
    const content = el('p', '', note.content);
    content.dataset.androidId = 'com.shanbay.sentence:id/tv_note_content';
    const star = el('button', 'note-star');
    star.type = 'button';
    star.dataset.androidId = 'com.shanbay.sentence:id/iv_note_star';
    const icon = el('img');
    icon.alt = '';
    star.append(icon);
    updateNoteStar(star, note);
    star.addEventListener('click', () => toggleNoteFavorite(note, star));
    row.append(content, star);
    entry.append(row);
    const meta = el('div', 'note-meta');
    if (note.officialLabel) meta.append(el('span', '', `扇贝官方 · ${note.officialLabel}`));
    if (note.author) meta.append(el('span', 'note-author', `作者：${note.author}`));
    if (meta.childNodes.length) entry.append(meta);
    if (note.mediaUrls.length) {
      const media = el('div', 'note-media');
      note.mediaUrls.forEach((url) => {
        const image = el('img');
        image.src = url;
        image.alt = '';
        media.append(image);
      });
      entry.append(media);
    }
    return entry;
  }));
}

async function toggleNoteFavorite(note, button) {
  if (!NOTE_FAVORITE_TYPES.has(note.type)) {

    return;
  }
  const wasCollected = Boolean(note.collectionId);
  const isOfficial = note.type === 1 || note.type === 2;
  button.disabled = true;
  try {
    if (wasCollected) {
      await api(`wordsapp/user_vocab_notes/${encodeURIComponent(note.collectionId)}?is_official=${isOfficial}`, {
        method: 'DELETE',
      });
      note.collectionId = '';
    } else {
      const payload = await api('wordsapp/vocab_notes/collect/v2', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ is_official: isOfficial, vocab_note_id: note.originalId || note.id }),
      });
      note.collectionId = payload?.id || note.id;
      note.type = Number(payload?.type) || note.type;
    }
    updateNoteStar(button, note);
  } catch (error) {
    note.collectionId = wasCollected ? note.collectionId : '';
    updateNoteStar(button, note);
    showSearchToast(`笔记收藏操作失败：${error.message}`);
  } finally {
    button.disabled = false;
  }
}

function renderAiQuestions(questions) {
  aiCard.hidden = !questions.length;
  aiQuestionList.replaceChildren(...questions.slice(0, 4).map((question) => {
    const button = el('button', 'ai-question', question.content || '');
    button.type = 'button';
    button.dataset.androidId = 'com.shanbay.sentence:id/tv_answer';
    button.addEventListener('click', () => loadAiQuestionAnswer(question.id, button));
    return button;
  }));
}

async function loadAiQuestionAnswer(questionId, button) {
  if (!questionId || button.disabled) return;
  button.disabled = true;
  try {
    const payload = await api(`learningcopilot/vocab_copilot/pre_vocab_question_answer/${encodeURIComponent(questionId)}?position=2`);
    const answer = payload?.answer?.content || payload?.answer?.markdown_content || '';
    if (!answer) throw new Error('回答为空');
    button.append(el('p', 'ai-answer', String(answer).replace(/\*\*/g, '')));
  } catch (error) {
    showSearchToast(`AI 回答读取失败：${error.message}`);
  } finally {
    button.disabled = false;
  }
}

function escapeSearchAiText(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderSearchAiMarkdown(markdown) {
  const escaped = String(markdown || '')
    .replace(/^>\s?/gm, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return escaped
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function renderSearchAiAnswer(answer) {
  searchAiAskQuestion.textContent = answer.question?.content || '';
  searchAiAskAnswer.classList.remove('is-expanded');
  searchAiAskAnswer.dataset.answerSource = String(answer.source || '');
  searchAiAskAnswer.dataset.questionLibraryMatched = answer.source === 'local_question_library' ? String(Boolean(answer.matched)) : '';
  searchAiAskAnswer.innerHTML = renderSearchAiMarkdown(answer.answer?.markdown_content || answer.answer?.content || '');
  const suggestions = answer.reco_quesitons || answer.reco_questions || [];
  searchAiAskSuggestions.innerHTML = suggestions.map((item) => (
    `<button class="ai-ask-suggestion" type="button" data-question-id="${item.id}">${escapeSearchAiText(item.content)}</button>`
  )).join('');
  searchAiAskSuggestions.querySelectorAll('.ai-ask-suggestion').forEach((button) => {
    button.addEventListener('click', () => loadSearchAiAnswer(button.dataset.questionId));
  });
  requestAnimationFrame(() => {
    searchAiAskExpand.hidden = searchAiAskAnswer.scrollHeight <= searchAiAskAnswer.clientHeight;
  });
}

function renderSearchAiProgress(answer) {
  searchAiAskQuestion.textContent = answer.question?.content || '';
  searchAiAskAnswer.innerHTML = renderSearchAiMarkdown(answer.answer?.markdown_content || answer.answer?.content || '');
}

function isFinalSearchAiAnswer(answer) {
  const status = Number(answer?.answer?.status);
  return status === 2 || Array.isArray(answer?.reco_questions) || Array.isArray(answer?.reco_quesitons);
}

async function pollSearchAiAnswerStream(questionId) {
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    const answer = await api(`learningcopilot/vocab_copilot/custom_question_answer/${encodeURIComponent(questionId)}/stream`);
    const status = Number(answer?.answer?.status);
    if ([-99, 30, 40, 50].includes(status)) throw new Error(answer?.msg || `AI answer status ${status}`);
    if (answer?.answer?.content) renderSearchAiProgress(answer);
    if (isFinalSearchAiAnswer(answer)) return answer;
    await new Promise((resolve) => setTimeout(resolve, 900));
  }
  throw new Error('AI \u56de\u7b54\u8d85\u65f6');
}

async function loadSearchAiAnswer(questionId) {
  if (!questionId) return false;
  try {
    const answer = await api(`learningcopilot/vocab_copilot/pre_vocab_question_answer/${encodeURIComponent(questionId)}?position=2`);
    renderSearchAiAnswer(answer);
    return true;
  } catch (error) {
    showSearchToast(`AI \u56de\u7b54\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`);
    return false;
  }
}

function renderSearchQuickQuestions(payload) {
  quickQuestionsPayload = payload || { user_questions: [], hot_questions: [] };
  const container = document.querySelector('#searchAiQuickAsk .ai-ask-quick__capsules');
  if (!container) return;
  const questions = quickQuestionsPayload.user_questions || [];
  const buttons = questions.map((item) => {
    const button = el('button', '', item.name || '');
    button.type = 'button';
    button.addEventListener('click', () => submitSearchQuickQuestion(item));
    return button;
  });
  const config = el('button', 'ai-quick-config', '\u5feb\u6377\u63d0\u95ee');
  config.type = 'button';
  config.addEventListener('click', () => quickAskConfig.open(quickQuestionsPayload));
  container.replaceChildren(...buttons, config);
}

async function streamSearchShortcutQuestion(item, onContent) {
  const response = await fetch('/sse-api/learningcopilot/sse/vocab_copilot/shortcut_question', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      content: item.name,
      shortcut_question_type: Number(item.type) === 0 ? 1 : 2,
      vocab_id: currentVocabularyId,
      quote_type: 0,
    }),
  });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let eventName = '';
  let dataLines = [];
  let content = '';
  let finished = false;
  const dispatch = () => {
    if (!eventName) return;
    if (eventName === 'content') {
      content += dataLines.join('\n');
      onContent(content);
    } else if (eventName === '__end__') {
      finished = true;
    }
    eventName = '';
    dataLines = [];
  };
  const consumeLine = (line) => {
    if (!line) {
      dispatch();
      return;
    }
    if (line.startsWith('event:')) eventName = line.slice(6).trim();
    if (line.startsWith('data:')) dataLines.push(line.startsWith('data: ') ? line.slice(6) : line.slice(5));
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf('\n');
    while (newline >= 0) {
      consumeLine(buffer.slice(0, newline).replace(/\r$/, ''));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf('\n');
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) consumeLine(buffer.replace(/\r$/, ''));
  dispatch();
  if (!finished) throw new Error('SSE \u672a\u6b63\u5e38\u7ed3\u675f');
  return content;
}

async function submitSearchQuickQuestion(item) {
  if (!currentVocabularyId || !item?.name || searchAiAskForm.dataset.busy === 'true') return;
  searchAiAskForm.dataset.busy = 'true';
  searchAiAskQuestion.textContent = item.name;
  searchAiAskAnswer.textContent = '\u6b63\u5728\u751f\u6210\u2026';
  searchAiAskSuggestions.replaceChildren();
  const quickButtons = [...document.querySelectorAll('#searchAiQuickAsk button')];
  quickButtons.forEach((button) => { button.disabled = true; button.classList.add('is-busy'); });
  try {
    const content = await streamSearchShortcutQuestion(item, (text) => {
      searchAiAskAnswer.innerHTML = renderSearchAiMarkdown(text);
    });
    renderSearchAiAnswer({ question: { content: item.name }, answer: { content, status: 2 }, reco_questions: [] });
  } catch (error) {
    searchAiAskAnswer.textContent = `AI \u56de\u7b54\u5931\u8d25\uff1a${error.message}`;
    showSearchToast('\u5feb\u6377\u63d0\u95ee\u6d41\u5f0f\u8bf7\u6c42\u5931\u8d25');
  } finally {
    searchAiAskForm.dataset.busy = 'false';
    quickButtons.forEach((button) => { button.disabled = false; button.classList.remove('is-busy'); });
  }
}

async function openSearchAiAsk() {
  if (!currentVocabularyId) {
    showSearchToast('\u5f53\u524d\u8bcd\u6761\u6ca1\u6709\u53ef\u7528\u7684 AI \u4e0a\u4e0b\u6587');
    return;
  }
  searchAiAskDialog.hidden = false;
  searchAiAskQuestion.textContent = '\u6b63\u5728\u8bfb\u53d6 AI \u95ee\u7b54\u2026';
  searchAiAskAnswer.textContent = '';
  searchAiAskSuggestions.replaceChildren();
  searchAiAskExpand.hidden = true;
  try {
    const [status, reco, quickQuestions] = await Promise.all([
      api('wordsapp/vocab_copilot_status'),
      api(`learningcopilot/vocab_copilot/${encodeURIComponent(currentVocabularyId)}/reco_pre_vocab_questions/?fail_count=0.0&vocab_type=2&position=2`),
      api('wordsapp/vocab_copilot/questions').catch(() => null),
    ]);
    renderSearchQuickQuestions(quickQuestions);
    if (!status?.is_available) throw new Error('\u4eca\u65e5 AI \u95ee\u7b54\u4e0d\u53ef\u7528');
    const questionId = reco?.reco_questions?.[0]?.id;
    if (!questionId) throw new Error('\u672a\u8fd4\u56de\u63a8\u8350\u95ee\u9898');
    if (!await loadSearchAiAnswer(questionId)) throw new Error('AI \u56de\u7b54\u63a5\u53e3\u4e0d\u53ef\u7528');
  } catch (error) {
    searchAiAskQuestion.textContent = 'AI \u95ee\u7b54\u6682\u65f6\u4e0d\u53ef\u7528';
    searchAiAskAnswer.textContent = '';
    showSearchToast(`AI \u95ee\u7b54\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`);
  }
}

async function submitSearchAiQuestion(content) {
  if (!currentVocabularyId || !content.trim() || searchAiAskForm.dataset.busy === 'true') return;
  const submit = searchAiAskForm.querySelector('button[type="submit"]');
  searchAiAskForm.dataset.busy = 'true';
  submit.disabled = true;
  searchAiAskQuestion.textContent = content.trim();
  searchAiAskAnswer.textContent = '\u6b63\u5728\u601d\u8003\u2026';
  searchAiAskSuggestions.replaceChildren();
  try {
    const submitted = await api('learningcopilot/vocab_copilot/custom_vocab_question', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ content: content.trim(), stream: true, vocab_id: currentVocabularyId }),
    });
    const finalAnswer = await pollSearchAiAnswerStream(submitted.id);
    renderSearchAiAnswer(finalAnswer);
    searchAiAskInput.value = '';
  } catch (error) {
    searchAiAskAnswer.textContent = `AI \u56de\u7b54\u5931\u8d25\uff1a${error.message}`;
    showSearchToast('\u81ea\u7531\u63d0\u95ee\u8bf7\u6c42\u6216\u6d41\u5f0f\u56de\u7b54\u5931\u8d25');
  } finally {
    searchAiAskForm.dataset.busy = 'false';
    submit.disabled = false;
  }
}

function setCollectionVisual(collected, busy = false) {
  wordCollectionButton.classList.toggle('is-collected', Boolean(collected));
  wordCollectionButton.setAttribute('aria-pressed', String(Boolean(collected)));
  wordCollectionButton.disabled = Boolean(busy || collectionBusy);
  wordCollectionLabel.textContent = collected ? '移出生词本' : '加入生词本';
  wordCollectionIcon.src = collected ? COLLECTION_COLLECTED_ICON : COLLECTION_UNCOLLECTED_ICON;
}

async function loadCollectionState(vocabularyId, detailToken) {
  const token = ++collectionCheckToken;
  setCollectionVisual(currentCollectionState === true, true);
  try {
    const payload = await api(`wordscollection/words_check?vocab_ids=${encodeURIComponent(vocabularyId)}`);
    const row = (payload?.objects || []).find((entry) => entry.vocab_id === vocabularyId) || payload?.objects?.[0];
    currentCollectionState = Boolean(row?.exists);
    if (token === collectionCheckToken && detailToken === detailSeq && vocabularyId === currentVocabularyId) {
      setCollectionVisual(currentCollectionState, false);
    }
  } catch {
    if (token === collectionCheckToken && detailToken === detailSeq && vocabularyId === currentVocabularyId) {
      setCollectionVisual(currentCollectionState === true, false);
    }
  }
}

async function toggleCollection() {
  const vocabularyId = currentVocabularyId;
  if (!vocabularyId || collectionBusy || wordCollectionButton.disabled) return;
  if (currentCollectionState === null) {
    await loadCollectionState(vocabularyId, detailSeq);
    if (currentCollectionState === null) return;
  }
  const wasCollected = currentCollectionState === true;
  collectionBusy = true;
  setCollectionVisual(wasCollected, true);
  try {
    if (wasCollected) {
      await api('wordscollection/words?book_type=0', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ vocab_ids: [vocabularyId] }),
      });
    } else {
      await api('wordscollection/words?book_type=0', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ business_id: COLLECTION_BUSINESS_ID, vocab_id: vocabularyId }),
      });
    }
    currentCollectionState = !wasCollected;
    setCollectionVisual(currentCollectionState, false);
  } catch (error) {
    currentCollectionState = wasCollected;
    setCollectionVisual(wasCollected, false);
    showSearchToast(`生词本操作失败：${error.message}`);
  } finally {
    collectionBusy = false;
    setCollectionVisual(currentCollectionState === true, false);
  }
}

function resetWordApplets() {
  phraseCard.hidden = true;
  notesCard.hidden = true;
  aiCard.hidden = true;
  detailAction.hidden = true;
  phraseList.replaceChildren();
  notesList.replaceChildren();
  aiQuestionList.replaceChildren();
}

function setDictionary(dictionary) {
  currentDictionary = dictionary;
  const collins = dictionary === 'collins';
  dictShanbay.classList.toggle('is-active', !collins);
  dictCollins.classList.toggle('is-active', collins);
  [definitionCard, exampleCard, synonymCard, rootCard, affixCard].forEach((card) => { card.hidden = collins; });
  collinsCard.hidden = !collins;
  collinsExamples.hidden = !collins;
}

function renderCollins(data, examples, freq) {
  const item = Array.isArray(data) ? data[0] : null;
  collinsCard.replaceChildren(el('span', 'card-title', '\u67ef\u6797\u65af\u8bcd\u5178'));
  if (!item) {
    collinsCard.append(el('p', 'card-text', '\u6682\u65e0\u67ef\u6797\u65af\u91ca\u4e49'));
    collinsExamples.replaceChildren(el('span', 'card-title', '\u67ef\u6797\u65af\u4f8b\u53e5'), el('p', 'card-text', '\u6682\u65e0\u4f8b\u53e5'));
    return;
  }
  const en = item.definitions?.en_v2 || item.definitions?.en || [];
  const cn = item.definitions?.cn || [];
  en.forEach((definition, index) => {
    const block = el('div', 'definition-row');
    block.append(el('span', 'collins-pos', definition.pos || ''));
    block.append(el('p', 'collins-def-en', String(definition.def || '').replace(/<[^>]+>/g, '')));
    if (cn[index]?.def) block.append(el('p', 'collins-def-cn', cn[index].def));
    collinsCard.append(block);
  });
  if (!en.length && !cn.length) collinsCard.append(el('p', 'card-text', '\u6682\u65e0\u67ef\u6797\u65af\u91ca\u4e49'));
  const frequency = Array.isArray(freq) ? freq[0]?.freq : null;
  if (frequency !== null && frequency !== undefined) collinsCard.append(el('p', 'collins-freq', `\u8003\u8bd5\u9891\u6b21\uff1a${frequency}`));
  collinsExamples.replaceChildren(el('span', 'card-title', '\u67ef\u6797\u65af\u4f8b\u53e5'));
  const rows = Array.isArray(examples) ? examples.slice(0, 5) : [];
  if (!rows.length) collinsExamples.append(el('p', 'card-text', '\u6682\u65e0\u4f8b\u53e5'));
  rows.forEach((example) => {
    const line = el('p', 'example-line', String(example.content_en || '').replace(/<[^>]+>/g, ''));
    line.append(el('div', 'example-translation', example.content_cn || ''));
    collinsExamples.append(line);
  });
}

async function loadCollins() {
  if (!currentVocabularyId) return;
  if (collinsLoadedFor === currentVocabularyId) return;
  showSearchToast('\u6b63\u5728\u8bfb\u53d6\u67ef\u6797\u65af\u8bcd\u5178\u2026');
  try {
    const id = encodeURIComponent(currentVocabularyId);
    const [senses, examples, freqs] = await Promise.all([
      apiCdn(`abc/applets/collins/batch/vocabulary_senses?ids=${id}&use_cdn=true`),
      apiCdn(`abc/applets/collins/batch/vocabulary_examples?ids=${id}&use_cdn=true&limit_per_senses=2`),
      apiCdn(`abc/applets/collins/batch/vocabulary_freqs?ids=${id}&use_cdn=true`),
    ]);
    renderCollins(senses, examples, freqs);
    collinsLoadedFor = currentVocabularyId;
    resultsEl.hidden = true;
    statusEl.hidden = true;
    detailEl.hidden = false;
  } catch (error) {
    try {
      const local = await fetch(`/local-vocab?vocabulary_id=${encodeURIComponent(currentVocabularyId)}`);
      if (!local.ok) throw new Error(`${local.status} local-vocab`);
      const data = await local.json();
      collinsCard.replaceChildren(el('span', 'card-title', '\u67ef\u6797\u65af\u8bcd\u5178'), ...(data.senses || []).map((sense) => {
        const row = el('div', 'definition-row');
        row.append(el('span', 'collins-pos', sense.pos || ''), el('p', 'collins-def-cn', sense.definition_cn || ''));
        return row;
      }));
      collinsExamples.replaceChildren(el('span', 'card-title', '\u67ef\u6797\u65af\u4f8b\u53e5'), el('p', 'card-text', '\u79bb\u7ebf\u8bcd\u5e93\u672a\u6536\u5f55\u67ef\u6797\u65af\u4f8b\u53e5'));
      collinsLoadedFor = currentVocabularyId;
      resultsEl.hidden = true;
      statusEl.hidden = true;
      detailEl.hidden = false;
    } catch {
      setDictionary('shanbay');
      showSearchToast(`\u67ef\u6797\u65af\u63a5\u53e3\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`);
    }
  }
}

function renderOfflineWord(data) {
  if (!data) return false;
  currentVocabularyId = data.vocabularyId || currentVocabularyId;
  currentCollectionState = null;
  resetWordApplets();
  collinsLoadedFor = '';
  setDictionary('shanbay');
  wordTitle.textContent = data.word || '';
  wordIpa.textContent = '';
  wordAudioUrl = '';
  renderDefinitions(data.senses || []);
  renderExamples([]);
  renderList(synonymCard, '近义词', []);
  renderList(rootCard, '词根', []);
  renderList(affixCard, '派生词', []);
  resultsEl.hidden = true;
  statusEl.hidden = true;
  detailEl.hidden = false;
  return true;
}

async function loadWord(vocabularyId) {
  searchAiAskDialog.hidden = true;
  showStatus('正在加载…');
  const detailToken = ++detailSeq;
  try {
    const id = encodeURIComponent(vocabularyId);
    const [vocab, senses, synonyms, roots, affixes, examples, phrases, notes, aiQuestions] = await Promise.all([
      api(`abc/words/vocabularies?vocabulary_ids=${id}&aggs=syllable`),
      api(`wordsapp/vocab/vocab_senses?dict_id=eeyvu&vocab_ids=${id}&use_cdn=redirect`),
      api(`abc/applets/synonym_words?vocabulary_ids=${id}`).catch(() => null),
      api(`abc/applets/single_roots?vocabulary_ids=${id}`).catch(() => null),
      api(`abc/applets/affixes?vocabulary_ids=${id}`).catch(() => null),
      api(`wordsapp/vocab/ext_examples?dict_id=eeyvu&with_ext_example_count_desc=true&with_highlights=true&vocab_ids=${id}`).catch(() => null),
      api(`apollo/phrase/user_phrase_words/vocab_ids?allow_limited_access=true&vocab_ids=${id}`).catch(() => null),
      api(`wordsapp/user_vocab_notes/vocab_detail/agg?vocab_id=${id}`).catch(() => null),
      api(`learningcopilot/vocab_copilot/${id}/reco_pre_vocab_questions/?fail_count=0.0&vocab_type=2&position=2`).catch(() => null),
    ]);
    if (detailToken !== detailSeq) return;
    currentVocabularyId = vocabularyId;
    currentCollectionState = null;
    collinsLoadedFor = '';
    dictCollins.hidden = false;
    setDictionary('shanbay');
    const word = (vocab.objects || [])[0] || {};
    const senseObject = (senses.objects || [])[0] || {};
    const allWordSenses = senseObject.senses || [];
    const preferredWordSenses = allWordSenses.filter((sense) => !sense.dictionary_id || sense.dictionary_id === 'eeyvu');
    const seenSenses = new Set();
    const wordSenses = (preferredWordSenses.length ? preferredWordSenses : allWordSenses).filter((sense) => {
      const key = `${sense.pos || ''}|${sense.definition_cn || ''}`;
      if (seenSenses.has(key)) return false;
      seenSenses.add(key);
      return true;
    });
    wordTitle.textContent = word.word || '';
    wordIpa.textContent = word.sound?.ipa_us || word.sound?.ipa_uk || '';
    wordAudioUrl = word.sound?.audio_us_urls?.[0] || word.sound?.audio_uk_urls?.[0] || '';
    renderDefinitions(wordSenses);
    renderExamples(examples?.objects?.[0]?.examples || []);
    const synonymRows = Array.isArray(synonyms) ? synonyms : (synonyms?.value || []);
    const synonymWords = synonymRows
      .flatMap((row) => row.synonym_words || [])
      .flatMap((group) => group.synonym_vocabularies || (group.word ? [group] : []));
    renderList(synonymCard, '近义词', synonymWords.map((item) => item.word).filter(Boolean));
    const rootRows = Array.isArray(roots) ? roots : (roots?.value || []);
    const rootWords = rootRows[0]?.single_roots || rootRows[0]?.singleRoots || [];
    renderList(rootCard, '词根', rootWords.map((item) => item.content).filter(Boolean));
    const affixRows = Array.isArray(affixes) ? affixes : (affixes?.value || []);
    const affixWords = affixRows[0]?.word_tree || [];
    renderList(affixCard, '派生词', affixWords.map((item) => item.word).filter((item) => item && item !== word.word));
    renderPhrases(phrases);
    renderNotes(mapNoteRows(notes));
    renderAiQuestions(aiQuestions?.reco_questions || []);
    detailAction.hidden = false;
    resultsEl.hidden = true;
    statusEl.hidden = true;
    detailEl.hidden = false;
    loadCollectionState(vocabularyId, detailToken);
  } catch (error) {
    if (detailToken !== detailSeq) return;
    try {
      const local = await fetch(`/local-vocab?vocabulary_id=${encodeURIComponent(vocabularyId)}`);
      if (!local.ok) throw new Error(`${local.status} local-vocab`);
      renderOfflineWord(await local.json());
    } catch {
      showStatus(`接口读取失败：${error.message}`, true);
    }
  }
}
dictShanbay.addEventListener('click', () => setDictionary('shanbay'));
dictCollins.addEventListener('click', () => {
  setDictionary('collins');
  loadCollins();
});

input.addEventListener('input', () => {
  window.clearTimeout(debounceTimer);
  const query = input.value;
  debounceTimer = window.setTimeout(() => search(query), 240);
});
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    window.clearTimeout(debounceTimer);
    search(input.value);
  }
});
document.querySelector('#wordAudio').addEventListener('click', () => {
  if (wordAudioUrl) new Audio(wordAudioUrl).play().catch(() => {});
});
wordCollectionButton.addEventListener('click', toggleCollection);
aiAskEntry.addEventListener('click', openSearchAiAsk);
document.querySelector('#searchAiAskClose').addEventListener('click', () => {
  searchAiAskDialog.hidden = true;
});
searchAiAskExpand.addEventListener('click', () => {
  searchAiAskAnswer.classList.add('is-expanded');
  searchAiAskExpand.hidden = true;
});
searchAiAskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitSearchAiQuestion(searchAiAskInput.value);
});
document.querySelector('#searchCancel').addEventListener('click', () => {
  if (!detailEl.hidden) {
    detailEl.hidden = true;
    resultsEl.hidden = false;
    statusEl.hidden = true;
  } else {
    window.location.href = './index.html';
  }
});
tabGeneral.addEventListener('click', () => {
  searchMode = 'general';
  tabGeneral.classList.add('is-active');
  tabBook.classList.remove('is-active');
  if (!input.value.trim()) {
    detailEl.hidden = true;
    resultsEl.hidden = true;
    statusEl.hidden = true;
    renderSearchHistory();
  } else {
    search(input.value);
  }
});
tabBook.addEventListener('click', () => {
  searchMode = 'book';
  tabBook.classList.add('is-active');
  tabGeneral.classList.remove('is-active');
  historyEl.hidden = true;
  if (input.value.trim()) {
    search(input.value);
  } else {
    showStatus('\u8f93\u5165\u82f1\u6587\u5355\u8bcd\u6216\u4e2d\u6587\u91ca\u4e49');
  }
});
document.querySelector('#clearSearchHistory').addEventListener('click', () => {
  localStorage.setItem(historyKey, '[]');
  renderSearchHistory();
});

const initialParams = new URLSearchParams(location.search);
const initialQuery = initialParams.get('q') || '';
const initialVocabId = initialParams.get('vocab_id') || '';
if (initialQuery) input.value = initialQuery;
if (initialVocabId) {
  loadWord(initialVocabId);
} else if (initialQuery) {
  search(initialQuery).then(() => document.querySelector('.result-item')?.click());
} else {
  renderSearchHistory();
  input.focus();
}

  return () => {
    environment.cleanup();
  };
}
