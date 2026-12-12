// Generated from the reverse-engineered upload-result.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface UploadResultControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountUploadResultController(root: HTMLElement, controllerOptions: UploadResultControllerOptions): () => void {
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

const context = (() => {
  try { return JSON.parse(sessionStorage.getItem('shanbei:word-collection-correction') || '{}'); } catch { return {}; }
})();
const words = Array.isArray(context.invalidWords) ? context.invalidWords.map((word) => String(word).trim()).filter(Boolean) : [];
const cards = words.map((word, index) => ({
  id: index,
  initialOriginal: word,
  original: word,
  section: 'failed',
  target: word,
  action: 'pending',
}));
const refs = {
  header: document.querySelector('#layout_header'),
  progressCount: document.querySelector('#tv_progress_count'),
  progress: document.querySelector('#pb_progress'),
  progressBar: document.querySelector('#pb_progress i'),
  loading: document.querySelector('#pb_loading'),
  list: document.querySelector('#rv'),
  bottom: document.querySelector('#layout_bottom'),
  submit: document.querySelector('#tv_submit'),
  toast: document.querySelector('#uploadResultToast'),
  editOverlay: document.querySelector('#wordEditOverlay'),
  editInput: document.querySelector('#et_input'),
  editClear: document.querySelector('#tv_clear'),
  editEmpty: document.querySelector('#tv_empty_tip'),
  editInputBox: document.querySelector('#fl_input'),
};
let toastTimer = 0;
let editingId = -1;

function showToast(message) {
  window.clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function normalizeKey(text) {
  return text.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function editDistance(left, right) {
  if (left === right) return 0;
  if (!left) return right.length;
  if (!right) return left.length;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= right.length; j += 1) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[right.length];
}

const ARTICLES = new Set(['a', 'an', 'the']);
const PREPOSITIONS = new Set(['in', 'on', 'to', 'of', 'for', 'with', 'at', 'from', 'by', 'about', 'into', 'over', 'as']);
const IRREGULAR_LEMMAS = new Map([
  ['had', 'have'], ['has', 'have'], ['paid', 'pay'], ['gave', 'give'], ['made', 'make'], ['said', 'say'],
  ['took', 'take'], ['went', 'go'], ['got', 'get'], ['came', 'come'], ['did', 'do'], ['done', 'do'],
  ['saw', 'see'], ['knew', 'know'], ['known', 'know'], ['found', 'find'], ['kept', 'keep'], ['left', 'leave'],
  ['felt', 'feel'], ['told', 'tell'], ['thought', 'think'], ['brought', 'bring'], ['bought', 'buy'],
  ['caught', 'catch'], ['taught', 'teach'], ['ran', 'run'], ['began', 'begin'], ['men', 'man'],
  ['women', 'woman'], ['children', 'child'], ['feet', 'foot'], ['teeth', 'tooth'], ['geese', 'goose'],
  ['mice', 'mouse'], ['were', 'be'], ['was', 'be'],
]);
const LEADING_CLAUSES = [['it', 'is'], ['it', 'has'], ['there', 'is'], ['this', 'is'], ['that', 'is']];
const CONTRACTIONS = [
  ["n't", ' not'], ["'re", ' are'], ["'ve", ' have'], ["'ll", ' will'], ["'d", ' would'], ["'m", ' am'],
  ['\u2019re', ' are'], ['\u2019ve', ' have'], ['\u2019ll', ' will'], ['\u2019d', ' would'], ['\u2019m', ' am'],
  ['n\u2019t', ' not'], ["'s", ' is'], ['\u2019s', ' is'],
];
const PHRASE_EXPANSIONS = new Map([
  ['from to', 'from \u2026 to \u2026'],
  ['either or', 'either \u2026 or \u2026'],
  ['neither nor', 'neither \u2026 nor \u2026'],
  ['between and', 'between \u2026 and \u2026'],
  ['not only but also', 'not only \u2026 but also \u2026'],
  ['so that', 'so \u2026 that \u2026'],
]);
const dictionaryCache = new Map();

function collapseWhitespace(value) {
  return String(value || '').trim().split(/\s+/).filter(Boolean).join(' ');
}

function splitWords(value) {
  return collapseWhitespace(String(value || '').toLowerCase()).split(' ').filter(Boolean);
}

function lemma(value) {
  const lower = String(value || '').toLowerCase();
  if (IRREGULAR_LEMMAS.has(lower)) return IRREGULAR_LEMMAS.get(lower);
  if (lower.length <= 3) return lower;
  if (lower.endsWith('ies') && lower.length > 4) return `${lower.slice(0, -3)}y`;
  if (lower.endsWith('ing') && lower.length > 5) return lower.slice(0, -3);
  if (lower.endsWith('ed') && lower.length > 4) return lower.slice(0, -2);
  if (lower.endsWith('es') && lower.length > 4) {
    const stem = lower.slice(0, -2);
    return /(s|x|z|o|ch|sh)$/.test(stem) ? stem : lower.slice(0, -1);
  }
  if (lower.endsWith('s') && !lower.endsWith('ss') && lower.length > 3) return lower.slice(0, -1);
  return lower;
}

function removeArticles(value) {
  return splitWords(value).filter((word) => !ARTICLES.has(word)).join(' ');
}

function removeLeadingArticle(value) {
  const words = splitWords(value);
  if (words.length && ARTICLES.has(words[0])) words.shift();
  return words.join(' ');
}

function expandContractions(value) {
  let result = String(value || '').toLowerCase();
  for (const [source, target] of CONTRACTIONS) result = result.split(source).join(target);
  return collapseWhitespace(result);
}

function dropLeadingClause(value) {
  const words = splitWords(value);
  for (const prefix of LEADING_CLAUSES) {
    if (words.length > prefix.length && prefix.every((word, index) => words[index] === word)) {
      return words.slice(prefix.length).join(' ');
    }
  }
  return words.join(' ');
}

function blankVariant(value) {
  const words = splitWords(value);
  const blankIndexes = [];
  words.forEach((word, index) => { if (word === 'A' || word === 'B') blankIndexes.push(index); });
  if (!blankIndexes.length || blankIndexes.every((index) => index === 0)) return null;
  const result = words.filter((word) => word !== 'A' && word !== 'B').join(' ');
  return result.toLowerCase();
}

function phraseVariant(value) {
  const words = splitWords(value);
  if (words.length >= 3 && PREPOSITIONS.has(words[words.length - 1])) return words.slice(1).join(' ');
  return words.join(' ');
}

function doingVariant(value) {
  const words = splitWords(value);
  if (words.length < 2) return null;
  if (words[words.length - 1] === 'doing') return collapseWhitespace(words.slice(0, -1).join(' '));
  if (words.length >= 3 && words[words.length - 1] === 'do' && words[words.length - 2] === 'to') return collapseWhitespace(words.slice(0, -1).join(' '));
  return null;
}

function expandPhrase(value) {
  return PHRASE_EXPANSIONS.get(splitWords(value).join(' ')) || null;
}

function lemmatizePhrase(value) {
  return splitWords(value).map(lemma).join(' ');
}

function similarWord(left, right) {
  const a = normalizeKey(left);
  const b = normalizeKey(right);
  if (!a || !b) return a === b;
  if (a === b || lemma(left) === lemma(right)) return true;
  return editDistance(a, b) <= (Math.min(a.length, b.length) >= 5 ? 2 : 1);
}

async function dictionaryResults(key) {
  const normalized = normalizeKey(key);
  if (!normalized) return [];
  if (dictionaryCache.has(normalized)) return dictionaryCache.get(normalized);
  const response = await Promise.all([
    fetch(`/local-search?q=${encodeURIComponent(key)}`, { cache: 'no-store' }).then((item) => item.ok ? item.json() : null).catch(() => null),
    fetch(`/local-suggest?q=${encodeURIComponent(key)}`, { cache: 'no-store' }).then((item) => item.ok ? item.json() : null).catch(() => null),
  ]);
  const rows = [...(response[0]?.results || []), ...(response[1]?.results || [])];
  const unique = new Map();
  rows.forEach((row) => {
    const word = String(row.word || '').trim();
    if (word && !unique.has(word)) unique.set(word, word);
  });
  const words = [...unique.values()];
  dictionaryCache.set(normalized, words);
  return words;
}

async function exactDictionary(key) {
  const normalized = normalizeKey(key);
  const words = await dictionaryResults(key);
  return words.find((word) => normalizeKey(word) === normalized) || null;
}


async function suggest(word) {
  try {
    const payload = await fetch(`/local-suggest?q=${encodeURIComponent(word)}`, { cache: 'no-store' });
    if (!payload.ok) return [];
    const data = await payload.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

async function analyzeTerm(term) {
  const collapsed = collapseWhitespace(term);
  const normalized = normalizeKey(collapsed);
  if (!normalized) return { section: 'failed', target: term, kind: 'failed' };
  const blank = blankVariant(collapsed);
  if (blank) {
    const exact = await exactDictionary(dropLeadingClause(blank));
    if (exact) return { section: 'suggestion', target: exact, kind: 'suggestion' };
  }
  const doing = doingVariant(collapsed);
  if (doing) {
    const exact = await exactDictionary(dropLeadingClause(doing));
    if (exact) return { section: 'suggestion', target: exact, kind: 'suggestion' };
  }
  const irregular = IRREGULAR_LEMMAS.get(collapsed.toLowerCase());
  if (irregular) return { section: 'suggestion', target: irregular, kind: 'suggestion' };
  const candidates = [...new Set([
    collapsed,
    lemmatizePhrase(collapsed),
    removeLeadingArticle(collapsed),
    removeArticles(collapsed),
    expandContractions(collapsed),
    dropLeadingClause(expandContractions(collapsed)),
    phraseVariant(collapsed),
    phraseVariant(removeArticles(collapsed)),
  ].map(collapseWhitespace).filter(Boolean))];
  const targetKeys = new Set(candidates.flatMap((key) => [
    normalizeKey(key),
    normalizeKey(lemmatizePhrase(key)),
    normalizeKey(removeLeadingArticle(key)),
    normalizeKey(removeArticles(key)),
    normalizeKey(expandContractions(key)),
    normalizeKey(dropLeadingClause(expandContractions(key))),
    normalizeKey(phraseVariant(key)),
  ]).filter(Boolean));
  const hits = [];
  const seen = new Set();
  for (const key of candidates) {
    for (const word of await dictionaryResults(key)) {
      const normalizedWord = normalizeKey(word);
      if (normalizedWord && !seen.has(normalizedWord)) {
        seen.add(normalizedWord);
        hits.push(word);
      }
    }
  }
  const recognized = hits.find((word) => targetKeys.has(normalizeKey(word)));
  if (recognized) return { section: 'suggestion', target: recognized, kind: 'recognized' };
  const phrase = phraseVariant(collapsed);
  const phraseExact = await exactDictionary(expandPhrase(phrase) || phrase);
  if (phraseExact) return { section: 'suggestion', target: phraseExact, kind: 'suggestion' };
  let best = null;
  let bestDistance = Infinity;
  for (const word of hits) {
    const distance = editDistance(normalized, normalizeKey(word));
    if (distance < bestDistance) {
      best = word;
      bestDistance = distance;
    }
  }
  if (best && bestDistance <= 1) return { section: 'suggestion', target: best, kind: 'recognized' };
  return { section: 'failed', target: term, kind: 'failed' };
}
function processedCount() {
  return cards.filter((card) => card.action === 'adopted' || card.action === 'completed').length;
}

function renderProgress() {
  const processed = processedCount();
  const total = cards.length;
  const percent = total ? Math.round((processed * 100) / total) : 100;
  refs.progressCount.textContent = `${processed}/${total}`;
  refs.progress.setAttribute('aria-valuemax', String(total || 1));
  refs.progress.setAttribute('aria-valuenow', String(processed));
  refs.progressBar.style.width = `${percent}%`;
}

function makeButton(className, label, onClick, androidId = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  if (androidId) button.dataset.androidId = androidId;
  button.addEventListener('click', onClick);
  return button;
}

function renderCards() {
  refs.list.replaceChildren(...cards.map((card) => {
    const root = document.createElement('article');
    root.className = 'upload-result-card';
    root.dataset.cardId = String(card.id);
    if (card.section === 'suggestion') {
      const text = document.createElement('div');
      text.className = 'upload-result-suggestion-text';
      text.dataset.androidId = 'com.shanbay.sentence:id/tv_text';
      const original = document.createElement('span');
      original.textContent = card.original;
      const arrow = document.createElement('span');
      arrow.className = 'upload-result-arrow';
      arrow.append(Object.assign(document.createElement('img'), {
        src: '/apk-resources/res/drawable-xxhdpi/biz_app_sdk_icon_arrow_right.png',
        alt: '',
      }));
      const target = document.createElement('span');
      target.className = 'target';
      target.textContent = card.target;
      text.append(original, arrow, target);
      const actions = document.createElement('div');
      actions.className = 'upload-result-card-actions';
      if (card.action === 'adopted') {
        const adopted = Object.assign(document.createElement('span'), { className: 'upload-result-adopted', textContent: '\u5df2\u91c7\u7eb3' });
        adopted.dataset.androidId = 'com.shanbay.sentence:id/tv_adopted';
        actions.append(adopted);
      } else {
        actions.append(
          makeButton('upload-result-action upload-result-modify', '\u4fee\u6539', () => openEdit(card.id), 'com.shanbay.sentence:id/tv_modify'),
          makeButton('upload-result-action upload-result-adopt', '采纳建议', () => {
            card.action = 'adopted';
            renderCards();
            renderProgress();
          }, 'com.shanbay.sentence:id/tv_adopt'),
        );
      }
      root.append(text, actions);
    } else {
      const row = document.createElement('div');
      row.className = 'upload-result-failed-row';
      const word = Object.assign(document.createElement('span'), { className: 'upload-result-word', textContent: card.original });
      word.dataset.androidId = 'com.shanbay.sentence:id/tv_word';
      row.append(word);
      row.append(makeButton('upload-result-action upload-result-modify', '\u4fee\u6539', () => openEdit(card.id), 'com.shanbay.sentence:id/tv_modify'));
      root.append(row);
    }
    return root;
  }));
}

function applyAnalysis(card, analysis, edited, fromEdit = false) {
  card.original = edited;
  card.section = analysis.section;
  card.target = analysis.target;
  card.action = fromEdit && analysis.kind === 'recognized' ? 'completed' : 'pending';
  if (fromEdit && analysis.kind === 'recognized') void 0;
}

function openEdit(id) {
  const card = cards.find((item) => item.id === id);
  if (!card) return;
  editingId = id;
  refs.editInput.value = card.original;
  refs.editEmpty.hidden = true;
  refs.editInputBox.classList.remove('is-error');
  refs.editClear.hidden = card.original.length === 0;
  refs.editOverlay.hidden = false;
  refs.editInput.focus();
}

function closeEdit() {
  editingId = -1;
  refs.editOverlay.hidden = true;
}

async function confirmEdit() {
  const card = cards.find((item) => item.id === editingId);
  if (!card) return;
  const value = refs.editInput.value.trim();
  if (!value) {
    refs.editEmpty.hidden = false;
    refs.editInputBox.classList.add('is-error');
    return;
  }
  const analysis = await analyzeTerm(value);
  applyAnalysis(card, analysis, value, true);
  closeEdit();
  renderCards();
  renderProgress();
}

function finish(mode) {
  const completedCards = cards.filter((card) => card.action === 'adopted' || card.action === 'completed');
  sessionStorage.setItem('shanbei:upload-result', JSON.stringify({
    mode,
    original: completedCards.map((card) => card.initialOriginal),
    edited: completedCards.map((card) => card.target),
  }));
  location.href = context.returnUrl || './add-word.html?book_type=0';
}

async function init() {
  refs.loading.hidden = false;
  refs.header.hidden = true;
  refs.progress.hidden = true;
  refs.bottom.hidden = true;
  for (const card of cards) {
    const analysis = await analyzeTerm(card.original);
    applyAnalysis(card, analysis, card.original, false);
  }
  refs.loading.hidden = true;
  refs.header.hidden = false;
  refs.progress.hidden = false;
  refs.bottom.hidden = false;
  renderCards();
  renderProgress();
}

refs.submit.addEventListener('click', () => finish('submit'));
document.querySelector('#uploadResultBack').addEventListener('click', () => finish('back'));
document.querySelector('#wordEditBackdrop').addEventListener('click', closeEdit);
document.querySelector('#tv_cancel').addEventListener('click', closeEdit);
document.querySelector('#tv_confirm').addEventListener('click', confirmEdit);
refs.editClear.addEventListener('click', () => {
  refs.editInput.value = '';
  refs.editClear.hidden = true;
  refs.editInput.focus();
});
refs.editInput.addEventListener('input', () => {
  const value = refs.editInput.value.trim();
  refs.editClear.hidden = !refs.editInput.value;
  if (value) {
    refs.editEmpty.hidden = true;
    refs.editInputBox.classList.remove('is-error');
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !refs.editOverlay.hidden) closeEdit();
});
init();

  return () => {
    environment.cleanup();
  };
}
