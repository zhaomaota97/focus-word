// Generated from the reverse-engineered phrase-learning-task.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhraseLearningTaskControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhraseLearningTaskController(root: HTMLElement, controllerOptions: PhraseLearningTaskControllerOptions): () => void {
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

const list = document.querySelector('#phraseTaskList');
const toast = document.querySelector('#phraseTaskToast');
const dialog = document.querySelector('#modeDialog');
const backdrop = document.querySelector('#modeBackdrop');
const options = document.querySelector('#modeOptions');
const confirm = document.querySelector('#confirmMode');
const params = new URLSearchParams(location.search);
const MODE_STORAGE_KEY = 'words-phrase-v2-mode';
const MODE_DEFS = [
{ id: 'spell', value: 1, emoji: '\u270d\ufe0f', title: '\u62fc\u5199\u6a21\u5f0f', description: '\u63d0\u9ad8\u77ed\u8bed\u62fc\u5199\u51c6\u786e\u6027' },
{ id: 'listen', value: 0, emoji: '\u{1f442}', title: '\u542c\u5199\u6a21\u5f0f', description: '\u63d0\u9ad8\u77ed\u8bed\u542c\u5199\u51c6\u786e\u6027' },
{ id: 'retell', value: 2, emoji: '\u{1f5e3}', title: '\u590d\u8ff0\u6a21\u5f0f', description: '\u63d0\u9ad8\u53e3\u8bed\u8868\u8fbe\u548c\u6d41\u5229\u5ea6' },
];
let state = null;
let selectedMode = readStoredMode();
let timer = 0;

function show(message) {
  clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function readStoredMode() {
  const stored = localStorage.getItem(MODE_STORAGE_KEY);
  if (!stored) return null;
  const value = Number(stored);
  return MODE_DEFS.find((mode) => mode.value === value)?.id ?? null;
}

function syncModeSelection() {
  options.querySelectorAll('[data-mode]').forEach((item) => {
    item.classList.toggle('is-selected', item.dataset.mode === selectedMode);
  });
  confirm.disabled = !selectedMode;
}

function openModeDialog() {
  syncModeSelection();
  dialog.hidden = false;
  backdrop.hidden = false;
}

function closeModeDialog() {
  dialog.hidden = true;
  backdrop.hidden = true;
}

function startTraining() {
  const mode = state?.modes.find((item) => item.id === selectedMode);
  if (!mode) {
    openModeDialog();
    return;
  }
  const query = new URLSearchParams({ mode: String(mode.value) });
  if (state?.bookId) query.set('book', state.bookId);
  if (state?.unitId) query.set('unit', state.unitId);
  location.href = `./phrase-training.html?${query}`;
}

function render() {
  if (!state) return;
  document.querySelector('#unitTitle').textContent = state.unit;
  document.querySelector('#taskTip').textContent = state.tip;
  list.innerHTML = state.phrases.map((item, index) => `<article class="phrase-task-row"><div><strong>${item.phrase}</strong><p>${item.definition}</p></div><button type="button" data-audio-index="${index}" aria-label="\u77ed\u8bed\u53d1\u97f3"><img class="phrase-native-audio" src="/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp" alt=""></button></article>`).join('');
  list.querySelectorAll('[data-audio-index]').forEach((button) => button.addEventListener('click', () => {
    const item = state.phrases[Number(button.dataset.audioIndex)];
    if (!item?.audioUrl) return void 0;
    new Audio(item.audioUrl).play().catch(() => void 0);
  }));
  options.innerHTML = state.modes.map((mode) => `<button class="mode-option${mode.id === selectedMode ? ' is-selected' : ''}" type="button" data-mode="${mode.id}" data-mode-value="${mode.value}"><span>${mode.emoji}</span><b>${mode.title}</b><small>${mode.description}</small></button>`).join('');
  syncModeSelection();
  options.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => {
    selectedMode = button.dataset.mode;
    syncModeSelection();
  }));
}

async function batched(path, ids, extra = {}) {
  const result = [];
  for (let offset = 0; offset < ids.length; offset += 10) {
    const payload = await ShanbayApi.get(path, { ...extra, vocab_ids: ids.slice(offset, offset + 10).join(',') });
    const decoded = payload?.data && window.ShanbayDecode ? window.ShanbayDecode.decodeJSON(payload.data) : payload;
    result.push(...(decoded?.objects || []));
  }
  return result;
}

async function loadFromApi() {
  const current = await ShanbayApi.get('/wordslearning/phrase/user_books/current');
  const book = current.phrase_book || {};
  const bookId = params.get('book') || book.id || current.phrase_book_id;
  if (!bookId) throw new Error('\u5f53\u524d\u77ed\u8bed\u4e66\u7f3a\u5c11 id');
  const unitIds = book.unit_ids || [];
  const [record, unitsPayload] = await Promise.all([
    ShanbayApi.get(`/wordslearning/phrase/user_books/${encodeURIComponent(bookId)}/learning/record`),
    ShanbayApi.get(`/wordslearning/phrase/books/${encodeURIComponent(bookId)}/units`, { unit_ids: unitIds.join(',') }),
  ]);
  const units = unitsPayload?.units || [];
  const completed = new Set(record?.unit_ids || []);
  const requestedUnit = params.get('unit');
  const unit = units.find((item) => item.id === requestedUnit)
    || units.find((item) => !completed.has(item.id))
    || units[0];
  if (!unit) throw new Error('\u77ed\u8bed\u4e66\u6ca1\u6709\u53ef\u5b66\u4e60\u5355\u5143');
  const items = await ShanbayApi.get(`/wordslearning/phrase/books/${encodeURIComponent(bookId)}/units/${encodeURIComponent(unit.id)}/items`);
  const ids = items?.phrase_ids || [];
  const dictId = book.dictionary_id || 'eeyvu';
  const [senses, examples] = await Promise.all([
    batched('/wordsapp/vocab/vocab_senses', ids, { dict_id: dictId, use_cdn: 'redirect' }),
    batched('/wordsapp/words/vocab_examples', ids, { dict_id: dictId }),
  ]);
  const senseMap = new Map(senses.map((item) => [item.vocabulary_id || item.id, item]));
  const exampleMap = new Map(examples.map((item) => [item.vocab_id || item.vocabulary_id || item.id, item]));
  const usableIds = ids.filter((id) => {
    const examplesForWord = exampleMap.get(id)?.examples || [];
    return examplesForWord.length && /<vocab>.*?<\/vocab>/g.test(examplesForWord[0]?.content_en || '');
  });
  return {
    unit: unit.name || '\u5b66\u4e60\u4efb\u52a1',
    tip: '\u9884\u4e60\u4e00\u4e0b\u672c\u8bfe\u7684\u77ed\u8bed\uff0c\u7136\u540e\u5f00\u59cb\u8bad\u7ec3\uff0c\u5de9\u56fa\u8bb0\u5fc6\u5427\uff01',
    phrases: usableIds.map((id) => {
      const vocab = senseMap.get(id) || {};
      const sound = vocab.sound || {};
      const sense = vocab.senses?.[0] || {};
      return {
        id,
        phrase: vocab.word || id,
        definition: sense.definition_cn || sense.definition_en || '',
        audioUrl: (sound.audio_us_urls || [])[0] || (sound.audio_uk_urls || [])[0] || '',
      };
    }),
    modes: MODE_DEFS,
    bookId,
    unitId: unit.id,
  };
}

document.querySelector('#phraseGo').addEventListener('click', startTraining);
document.querySelector('#modeHelp').addEventListener('click', openModeDialog);
backdrop.addEventListener('click', closeModeDialog);
confirm.addEventListener('click', () => {
  const mode = state?.modes.find((item) => item.id === selectedMode);
  if (!mode) return;
  localStorage.setItem(MODE_STORAGE_KEY, String(mode.value));
  closeModeDialog();
  startTraining();
});

(async () => {
  ShanbayApi.markSource('loading');
  try {
    state = await loadFromApi();
    ShanbayApi.markSource('api');
    render();
  } catch (error) {
    console.warn('phrase task live API unavailable', error.status || error.message);
    state = null;
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    document.querySelector('#unitTitle').textContent = '--';
    document.querySelector('#taskTip').textContent = `\u77ed\u8bed\u4efb\u52a1\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`;
    list.innerHTML = '';
    confirm.disabled = true;
    void 0;
  }
})();

  return () => {
    environment.cleanup();
  };
}
