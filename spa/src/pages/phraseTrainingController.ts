// Generated from the reverse-engineered phrase-training.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhraseTrainingControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhraseTrainingController(root: HTMLElement, controllerOptions: PhraseTrainingControllerOptions): () => void {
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
const mode = Number.parseInt(params.get('mode') || '0', 10);
const MODE_META = {
  0: { title: '\u542c\u5199\u6a21\u5f0f', key: 'listen' },
  1: { title: '\u62fc\u5199\u6a21\u5f0f', key: 'spell' },
  2: { title: '\u590d\u8ff0\u6a21\u5f0f', key: 'retell' },
};
const HINT_ICON = '/phrase-assets/phrase-hint.png';
const refs = {
  shellHeader: document.querySelector('header'),
  dashboard: document.querySelector('#dashboard'),
  training: document.querySelector('#training'),
  result: document.querySelector('#result'),
  resultSummary: document.querySelector('#resultSummary'),
  checkin: document.querySelector('#checkinButton'),
  summaryPhrases: document.querySelector('#summaryPhrases'),
  summaryMask: document.querySelector('#summaryMask'),
  unitTitle: document.querySelector('#unitTitle'),
  phraseCount: document.querySelector('#phraseCount'),
  list: document.querySelector('#phraseList'),
  start: document.querySelector('#startTraining'),
  title: document.querySelector('#trainingTitle'),
  bar: document.querySelector('#trainingBar'),
  progressKnown: document.querySelector('[data-progress="known"]'),
  progressInit: document.querySelector('[data-progress="init"]'),
  progressFailed: document.querySelector('[data-progress="failed"]'),
  count: document.querySelector('#trainingCount'),
  translation: document.querySelector('#trainingTranslation'),
  stage: document.querySelector('#trainingStage'),
  tips: document.querySelector('#trainingTips'),
  toast: document.querySelector('#toast'),
};
let phrases = [];
let trainingIndex = 0;
let knownCount = 0;
let unknownCount = 0;
let currentMarkedUnknown = false;
let currentReviewVisible = false;
let hintClicks = 0;
let tipsVisible = false;
let blankInputs = [];
let retellRevealed = new Set();
let toastTimer = 0;
let audio = null;
let currentBookId = '';
let currentUnitId = '';
let trainingStartedAt = 0;
let submitting = false;
let learningTime = 0;
let checkinBusy = false;
let checkedIn = false;
let summaryMasked = true;
const summaryRevealed = new Set();
const phraseResults = new Map();

function show(message) {
  clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function phraseAudioIcon() {
  const image = element('img', 'phrase-native-audio', '');
  image.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp';
  image.alt = '';
  return image;
}

function audioUrl(vocab) {
  return vocab?.sound?.audio_us_urls?.[0]
    || vocab?.sound?.audio_uk_urls?.[0]
    || vocab?.senses?.[0]?.sound?.audio_def_cn_url
    || '';
}

function exampleAudio(phrase) {
  return phrase?.example?.pronunciationUrl || audioUrl(phrase);
}

function playUrl(url) {
  if (!url) {
    void 0;
    return;
  }
  if (audio) audio.pause();
  audio = new Audio(url);
  audio.play().catch(() => void 0);
}

function play(vocab) {
  playUrl(audioUrl(vocab));
}

function parseExampleTokens(content) {
  const tokens = [];
  String(content || '').split(/(<vocab>.*?<\/vocab>)/).forEach((segment) => {
    const marker = segment.match(/<vocab>(.*?)<\/vocab>/);
    const text = marker ? marker[1] : segment;
    text.split(/\b(\w+(?:[-']\w+)?)\b/).filter(Boolean).forEach((token) => {
      tokens.push({ blank: token !== ' ' && Boolean(marker), cont: token });
    });
  });
  return tokens;
}

function renderDashboard(unitName, vocabList) {
  refs.unitTitle.textContent = unitName || '\u5b66\u4e60\u4efb\u52a1';
  refs.phraseCount.textContent = `${vocabList.length} \u4e2a\u77ed\u8bed`;
  refs.list.innerHTML = vocabList.map((vocab) => {
    const definition = vocab.senses?.[0]?.definition_cn || '';
    return `<article class="phrase-row"><div><strong>${vocab.word || ''}</strong><p>${definition}</p></div><button type="button" data-audio="${vocab.vocabulary_id || vocab.id || ''}"><img class="phrase-native-audio" src="/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp" alt=""></button></article>`;
  }).join('');
  refs.list.querySelectorAll('[data-audio]').forEach((button) => button.addEventListener('click', () => {
    const vocab = vocabList.find((item) => (item.vocabulary_id || item.id) === button.dataset.audio);
    play(vocab);
  }));
}

function updateProgress() {
  const total = Math.max(1, phrases.length);
  const remaining = Math.max(0, phrases.length - knownCount - unknownCount);
  if (refs.progressKnown) refs.progressKnown.style.flexGrow = String(knownCount);
  if (refs.progressInit) refs.progressInit.style.flexGrow = String(remaining);
  if (refs.progressFailed) refs.progressFailed.style.flexGrow = String(unknownCount);
  if (refs.progressKnown) refs.progressKnown.hidden = knownCount === 0;
  if (refs.progressInit) refs.progressInit.hidden = remaining === 0;
  if (refs.progressFailed) refs.progressFailed.hidden = unknownCount === 0;
  refs.bar?.setAttribute('aria-label', `${knownCount}/${total} \u5df2\u5b8c\u6210\uff0c${unknownCount} \u4e2a\u9700\u8981\u590d\u4e60`);
}

function markUnknownOnce() {
  if (currentMarkedUnknown) return;
  currentMarkedUnknown = true;
  unknownCount += 1;
  phraseResults.set(trainingIndex, 'failed');
  updateProgress();
}

function markKnown() {
  if (!currentMarkedUnknown) {
    knownCount += 1;
    phraseResults.set(trainingIndex, 'known');
  }
  updateProgress();
}

function answerTokens(phrase, className = '') {
  const fragment = document.createDocumentFragment();
  phrase.tokens.forEach((token) => {
    if (!token.blank) {
      fragment.append(document.createTextNode(token.cont));
      return;
    }
    fragment.append(element('span', className || 'answer-word-blank', token.cont));
  });
  return fragment;
}

function showReview(phrase) {
  currentReviewVisible = true;
  refs.stage.replaceChildren();
  refs.tips.replaceChildren();
  const wrap = element('div', 'repeat-mode-wrap review-mode');
  const inner = element('div', 'repeat-mode-inner');
  const answer = element('div', 'review-answer');
  answer.append(answerTokens(phrase));
  inner.append(answer);
  const url = exampleAudio(phrase);
  if (url) {
    const audioButton = element('button', 'review-audio', '');
    audioButton.append(phraseAudioIcon());
    audioButton.type = 'button';
    audioButton.setAttribute('aria-label', '\u77ed\u8bed\u53d1\u97f3');
    audioButton.addEventListener('click', () => playUrl(url));
    inner.append(audioButton);
  }
  wrap.append(inner);

  const tips = element('div', 'phrase-tip-card');
  tips.append(element('div', 'phrase-tip-title', '\u77ed\u8bed\u91ca\u4e49\uff1a'));
  const sense = element('div', 'phrase-sense-row');
  sense.append(element('strong', '', phrase.sense?.word || phrase.word || ''));
  if (phrase.sense?.pronunciationUrl) {
    const sound = element('button', 'phrase-sense-audio', '');
    sound.append(phraseAudioIcon());
    sound.type = 'button';
    sound.setAttribute('aria-label', '\u77ed\u8bed\u53d1\u97f3');
    sound.addEventListener('click', () => playUrl(phrase.sense.pronunciationUrl));
    sense.append(sound);
  }
  tips.append(sense);
  tips.append(element('div', 'phrase-sense-cn', phrase.sense?.cn || ''));
  wrap.append(tips);

  if (currentMarkedUnknown) {
    wrap.append(element('div', 'review-extra', '\u8be5\u77ed\u8bed\u5c06\u5728\u7a0d\u540e\u7ee7\u7eed\u5b89\u6392\u5b66\u4e60'));
  }
  const next = element('button', 'phrase-primary-button', '\u4e0b\u4e00\u4e2a');
  next.type = 'button';
  next.id = 'phraseNext';
  next.addEventListener('click', nextPhrase);
  wrap.append(next);
  refs.stage.append(wrap);
}

function completeCurrent(phrase) {
  if (currentReviewVisible) return;
  markKnown();
  showReview(phrase);
}

function nextPhrase() {
  trainingIndex += 1;
  resetCurrentState();
  renderTraining();
}

function resetCurrentState() {
  currentMarkedUnknown = false;
  currentReviewVisible = false;
  hintClicks = 0;
  tipsVisible = false;
  blankInputs = [];
  retellRevealed = new Set();
}

function renderSummary() {
  if (!refs.summaryPhrases) return;
  refs.summaryPhrases.replaceChildren(...phrases.map((phrase, index) => {
    const item = element('article', 'summary-phrase');
    const title = element('div', 'summary-phrase-title');
    const word = element('span', phraseResults.get(index) === 'failed' ? 'is-failed' : '', phrase.word || '');
    const audioButton = element('button', 'summary-audio');
    audioButton.type = 'button';
    audioButton.setAttribute('aria-label', '短语发音');
    const audioIcon = element('img');
    audioIcon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_media_icon_audio_v2.webp';
    audioIcon.alt = '';
    audioButton.append(audioIcon);
    audioButton.addEventListener('click', () => playUrl(audioUrl(phrase)));
    title.append(word, audioButton);
    item.append(title);
    const desc = element('div', 'summary-phrase-desc');
    if (summaryMasked && !summaryRevealed.has(phrase.id)) {
      const shelter = element('button', 'summary-shelter');
      shelter.type = 'button';
      shelter.setAttribute('aria-label', '点击查看释义');
      shelter.addEventListener('click', () => {
        summaryRevealed.add(phrase.id);
        renderSummary();
      });
      desc.append(shelter);
    } else {
      desc.textContent = phrase.sense?.cn || '';
    }
    item.append(desc);
    return item;
  }));
}

function finishTraining() {
  refs.training.hidden = true;
  refs.dashboard.hidden = true;
  if (refs.shellHeader) refs.shellHeader.hidden = true;
  renderSummary();
  refs.result.hidden = false;
  void submitTraining();
}

function renderHintTips(phrase) {
  if (!refs.tips || mode === 2 || currentReviewVisible) return;
  refs.tips.replaceChildren();
  if (tipsVisible) {
    const card = element('div', 'phrase-tip-card');
    card.append(element('div', 'phrase-tip-title', '\u6b63\u786e\u7b54\u6848\uff1a'));
    const answer = element('div', 'phrase-tip-answer');
    answer.append(answerTokens(phrase));
    card.append(answer);
    refs.tips.append(card);
    const continueButton = element('button', 'phrase-primary-button', '\u7ee7\u7eed\u7ec3\u4e60');
    continueButton.type = 'button';
    continueButton.addEventListener('click', () => {
      tipsVisible = false;
      renderHintTips(phrase);
      focusNextBlank();
    });
    refs.tips.append(continueButton);
    return;
  }
  const hint = element('button', 'phrase-hint');
  hint.type = 'button';
  const icon = element('img');
  icon.src = HINT_ICON;
  icon.alt = '\u63d0\u793a';
  hint.append(icon, document.createTextNode('\u63d0\u793a'));
  hint.addEventListener('click', () => {
    hintClicks += 1;
    if (mode === 0) {
      tipsVisible = true;
      markUnknownOnce();
    } else {
      playUrl(exampleAudio(phrase));
      if (hintClicks > 1) {
        tipsVisible = true;
        markUnknownOnce();
      }
    }
    renderHintTips(phrase);
  });
  refs.tips.append(hint);
}

function blankIsCorrect(input) {
  const word = input.dataset.word || '';
  return input.value.trim().toLocaleLowerCase() === word.toLocaleLowerCase();
}

function updateBlankState(input) {
  const word = (input.dataset.word || '').toLocaleLowerCase();
  const value = input.value.trim().toLocaleLowerCase();
  const wrap = input.closest('.phrase-blank');
  if (!wrap) return;
  wrap.classList.toggle('is-correct', Boolean(value) && value === word);
  wrap.classList.toggle('is-wrong', Boolean(value) && !word.startsWith(value));
}

function focusNextBlank() {
  const next = blankInputs.find((input) => !blankIsCorrect(input));
  if (next) {
    next.focus();
    return;
  }
  const phrase = phrases[trainingIndex];
  if (phrase) completeCurrent(phrase);
}

function handleBlankInput(event) {
  const input = event.currentTarget;
  input.value = input.value.trim();
  updateBlankState(input);
  if (!blankIsCorrect(input)) return;
  const remaining = blankInputs.find((item) => item !== input && !blankIsCorrect(item));
  if (remaining) setTimeout(() => remaining.focus(), 100);
  else setTimeout(() => completeCurrent(phrases[trainingIndex]), 100);
}

function renderBlankExercise(phrase) {
  const sentence = element('div', 'phrase-example-en');
  blankInputs = [];
  phrase.tokens.forEach((token, index) => {
    if (!token.blank) {
      sentence.append(document.createTextNode(token.cont));
      return;
    }
    const blank = element('span', 'phrase-blank');
    blank.dataset.tokenIndex = String(index);
    const answer = element('span', 'phrase-blank-answer', token.cont);
    const wrap = element('span', 'phrase-input-wrap');
    const input = element('input', 'phrase-blank-input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.autocorrect = 'off';
    input.spellcheck = false;
    input.dataset.word = token.cont;
    input.style.width = `${Math.max(28, token.cont.length * 11)}px`;
    input.addEventListener('input', handleBlankInput);
    input.addEventListener('focus', () => {
      if (tipsVisible) {
        tipsVisible = false;
        renderHintTips(phrase);
      }
    });
    wrap.append(input, answer);
    blank.append(wrap);
    sentence.append(blank);
    blankInputs.push(input);
  });
  refs.stage.append(sentence);
  renderHintTips(phrase);
  focusNextBlank();
}

function renderRetell(phrase) {
  const wrap = element('div', 'repeat-mode-wrap');
  const inner = element('div', 'repeat-mode-inner');
  const words = element('p', 'repeat-words');
  const blanks = [];
  phrase.tokens.forEach((token, index) => {
    if (!token.blank) {
      words.append(document.createTextNode(token.cont));
      return;
    }
    const word = element('button', 'retell-word is-masked', token.cont);
    word.type = 'button';
    word.dataset.index = String(index);
    word.addEventListener('click', () => {
      retellRevealed.add(index);
      word.classList.remove('is-masked');
      word.classList.add('is-revealed');
      renderRetellAudio(phrase, inner);
    });
    blanks.push(word);
    words.append(word);
  });
  inner.append(words);
  wrap.append(inner);
  const url = exampleAudio(phrase);
  if (url) {
    const audioButton = element('button', 'review-audio', '');
    audioButton.append(phraseAudioIcon());
    audioButton.type = 'button';
    audioButton.setAttribute('aria-label', '\u77ed\u8bed\u53d1\u97f3');
    audioButton.addEventListener('click', () => playUrl(url));
    inner.append(audioButton);
  }
  const buttons = element('div', 'repeat-mode-buttons');
  buttons.append(element('span', 'repeat-mode-intro', '\u70b9\u51fb\u88ab\u906e\u6321\u5355\u8bcd\u53ef\u67e5\u770b\u63d0\u793a'));
  const know = element('button', 'repeat-know', '\u6d41\u5229\u590d\u8ff0');
  know.type = 'button';
  know.id = 'retellKnow';
  know.addEventListener('click', () => {
    if (currentReviewVisible) return;
    markKnown();
    showReview(phrase);
  });
  const unknow = element('button', 'repeat-unknown', '\u65e0\u6cd5\u590d\u8ff0');
  unknow.type = 'button';
  unknow.id = 'retellUnknown';
  unknow.addEventListener('click', () => {
    if (currentReviewVisible) return;
    markUnknownOnce();
    showReview(phrase);
  });
  buttons.append(know, unknow);
  wrap.append(buttons);
  refs.stage.append(wrap);
}

function renderRetellAudio(phrase, inner) {
  if (!retellRevealed.size || inner.querySelector('.review-audio')) return;
  const url = exampleAudio(phrase);
  if (!url) return;
  const audioButton = element('button', 'review-audio', '');
  audioButton.append(phraseAudioIcon());
  audioButton.type = 'button';
  audioButton.setAttribute('aria-label', '\u77ed\u8bed\u53d1\u97f3');
  audioButton.addEventListener('click', () => playUrl(url));
  inner.append(audioButton);
}

function renderTraining() {
  const phrase = phrases[trainingIndex];
  if (!phrase) {
    finishTraining();
    return;
  }
  refs.training.hidden = false;
  refs.dashboard.hidden = true;
  refs.result.hidden = true;
  refs.count.textContent = `${trainingIndex + 1} / ${phrases.length}`;
  refs.title.textContent = MODE_META[mode]?.title || '\u77ed\u8bed\u5b66\u4e60';
  refs.translation.textContent = phrase.example?.cn || '';
  refs.stage.replaceChildren();
  refs.tips.replaceChildren();
  updateProgress();
  if (mode === 2) {
    renderRetell(phrase);
  } else {
    renderBlankExercise(phrase);
    if (mode === 0) setTimeout(() => playUrl(exampleAudio(phrase)), 80);
  }
}

async function submitTraining() {
  if (submitting || !currentBookId || !currentUnitId) return false;
  submitting = true;
  learningTime = Math.max(0, Math.round((Date.now() - trainingStartedAt) / 1000));
  refs.resultSummary.textContent = `\u672c\u7ec4 ${phrases.length} \u4e2a\u77ed\u8bed \u00b7 \u7528\u65f6 ${learningTime} \u79d2`;
  try {
    await ShanbayApi.put(`/wordslearning/phrase/user_books/${encodeURIComponent(currentBookId)}/learning/record`, {
      unit_id: currentUnitId,
      learning_time: learningTime,
      mode,
    });
    ShanbayApi.markSource('api', { scope: 'phrase-training-submit' });
    void 0;
    return true;
  } catch (error) {
    ShanbayApi.markSource('unavailable', { scope: 'phrase-training-submit', reason: error.status || error.message });
    void 0;
    return false;
  } finally {
    submitting = false;
  }
}

async function submitCheckin() {
  if (checkinBusy || checkedIn) return;
  checkinBusy = true;
  refs.checkin.disabled = true;
  refs.checkin.textContent = '\u6253\u5361\u4e2d\u2026';
  try {
    await ShanbayApi.request('/uc/checkin/logs', { method: 'POST' });
    checkedIn = true;
    refs.checkin.textContent = '\u5df2\u6253\u5361';
    show('\u6253\u5361\u6210\u529f');
  } catch (error) {
    const status = await ShanbayApi.get('/uc/checkin/status').catch(() => null);
    if (status?.status === 'HAVE_CHECKIN') {
      checkedIn = true;
      refs.checkin.textContent = '\u5df2\u6253\u5361';
    } else {
      refs.checkin.disabled = false;
      refs.checkin.textContent = '\u53bb\u6253\u5361';
      show('\u6253\u5361\u5931\u8d25');
    }
  } finally {
    checkinBusy = false;
  }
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
  const [record, unitsPayload] = await Promise.all([
    ShanbayApi.get(`/wordslearning/phrase/user_books/${encodeURIComponent(bookId)}/learning/record`),
    ShanbayApi.get(`/wordslearning/phrase/books/${encodeURIComponent(bookId)}/units`, { unit_ids: (book.unit_ids || []).join(',') }),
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
  const [senses, examples] = await Promise.all([
    batched('/wordsapp/vocab/vocab_senses', ids, { dict_id: book.dictionary_id || 'eeyvu', use_cdn: 'redirect' }),
    batched('/wordsapp/words/vocab_examples', ids, { dict_id: book.dictionary_id || 'eeyvu' }),
  ]);
  const senseMap = new Map(senses.map((vocab) => [vocab.vocabulary_id || vocab.id, vocab]));
  const exampleMap = new Map(examples.map((item) => [item.vocab_id || item.vocabulary_id || item.id, item]));
  const usable = ids.filter((id) => {
    const example = exampleMap.get(id)?.examples?.[0];
    return example && /<vocab>.*?<\/vocab>/g.test(example.content_en || '');
  });
  const vocabList = usable.map((id) => {
    const vocab = senseMap.get(id) || {};
    const example = exampleMap.get(id)?.examples?.[0] || {};
    const sense = vocab.senses?.[0] || {};
    const phraseAudio = audioUrl(vocab);
    return {
      ...vocab,
      id,
      word: vocab.word || id,
      sense: {
        word: vocab.word || id,
        cn: sense.definition_cn || sense.definition_en || '',
        pronunciationUrl: phraseAudio,
      },
      example: {
        en: example.content_en || '',
        cn: example.content_cn || '',
        pronunciationUrl: example.audio_us_urls?.[0] || example.audio_uk_urls?.[0] || example.audio_def_cn_url || phraseAudio,
      },
      tokens: parseExampleTokens(example.content_en || ''),
    };
  });
  return { bookId, unitId: unit.id, unitName: unit.name || '\u5b66\u4e60\u4efb\u52a1', vocabList };
}

async function boot() {
  ShanbayApi.markSource('loading');
  refs.unitTitle.textContent = '--';
  refs.phraseCount.textContent = '--';
  refs.list.innerHTML = '<p class="phrase-loading">\u6b63\u5728\u8bfb\u53d6\u77ed\u8bed\u5b66\u4e60\u6570\u636e\u2026</p>';
  try {
    const live = await loadFromApi();
    phrases = live.vocabList;
    currentBookId = live.bookId;
    currentUnitId = live.unitId;
    renderDashboard(live.unitName, phrases);
    ShanbayApi.markSource('api');
  } catch (error) {
    console.warn('phrase training live API unavailable', error.status || error.message);
    phrases = [];
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    refs.list.innerHTML = `<p class="phrase-loading">\u77ed\u8bed\u5b66\u4e60\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</p>`;
    void 0;
  }
}

refs.start.addEventListener('click', () => {
  if (refs.shellHeader) refs.shellHeader.hidden = false;
  trainingIndex = 0;
  knownCount = 0;
  unknownCount = 0;
  summaryMasked = true;
  summaryRevealed.clear();
  phraseResults.clear();
  if (refs.summaryMask) refs.summaryMask.checked = true;
  resetCurrentState();
  trainingStartedAt = Date.now();
  renderTraining();
});
refs.summaryMask?.addEventListener('change', () => {
  summaryMasked = refs.summaryMask.checked;
  if (!summaryMasked) summaryRevealed.clear();
  renderSummary();
});
refs.checkin.addEventListener('click', submitCheckin);
boot();

  return () => {
    environment.cleanup();
  };
}
