// Generated from the reverse-engineered word-test.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WordTestControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWordTestController(root: HTMLElement, controllerOptions: WordTestControllerOptions): () => void {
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

const API_BASE = '/shanbay-api';
let materialBookId = '';
const GROUP_SIZE = 7; // Runtime evidence: test-session-fresh summaries occur after 7, 7, then 6 words.
const AUDIO_ICON = '/apk-resources/res/drawable-xxhdpi/biz_icon_detail_word_audio.png';
const CORRECT_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_test_icon_answer_right.webp';
const WRONG_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_test_icon_answer_error.webp';

const refs = {
  app: document.querySelector('#wordTestApp'),
  loading: document.querySelector('#loadingView'),
  question: document.querySelector('#questionView'),
  questionScroll: document.querySelector('#questionScroll'),
  spell: document.querySelector('#spellView'),
  speak: document.querySelector('#speakView'),
  speakSense: document.querySelector('#speakSense'),
  speakTip: document.querySelector('#speakTip'),
  speakRecord: document.querySelector('#speakRecord'),
  speakResult: document.querySelector('#speakResult'),
  speakTarget: document.querySelector('#speakTarget'),
  speakTranscript: document.querySelector('#speakTranscript'),
  speakNext: document.querySelector('#speakNext'),
  spellForm: document.querySelector('#spellForm'),
  spellInput: document.querySelector('#wordInput'),
  spellSense: document.querySelector('#tvSense'),
  spellTip: document.querySelector('#ivTip'),
  spellPlay: document.querySelector('#ivPlay'),
  spellSubmit: document.querySelector('#ivSubmit'),
  link: document.querySelector('#linkView'),
  linkBoard: document.querySelector('#linkBoard'),
  linkProgress: document.querySelector('#linkProgressText'),
  linkBack: document.querySelector('#linkBack'),
  linkSettings: document.querySelector('#linkSettings'),
  linkSettingsDismiss: document.querySelector('#linkSettingsDismiss'),
  linkSettingsPanel: document.querySelector('#linkSettingsPanel'),
  linkVoiceSwitch: document.querySelector('#linkVoiceSwitch'),
  linkSfxSwitch: document.querySelector('#linkSfxSwitch'),
  linkSwitchClassic: document.querySelector('#linkSwitchClassic'),
  linkSwitchConfirm: document.querySelector('#linkSwitchConfirm'),
  linkConfirmCancel: document.querySelector('#linkConfirmCancel'),
  linkConfirmOk: document.querySelector('#linkConfirmOk'),
  summary: document.querySelector('#summaryView'),
  result: document.querySelector('#resultView'),
  error: document.querySelector('#errorView'),
  errorMessage: document.querySelector('#errorMessage'),
  progress: document.querySelector('#progressBar'),
  barRight: document.querySelector('#barRight'),
  barTodo: document.querySelector('#barTodo'),
  barWrong: document.querySelector('#barWrong'),
  tvWord: document.querySelector('#tvWord'),
  tvIpa: document.querySelector('#tvIpa'),
  textAnswer: document.querySelector('#textAnswer'),
  vocabWord: document.querySelector('#vocabWord'),
  audio: document.querySelector('#ivAudio'),
  answers: document.querySelector('#answerView'),
  next: document.querySelector('#containerNext'),
  summaryList: document.querySelector('#summaryList'),
  summarySwitch: document.querySelector('#summarySwitch'),
  summaryControl: document.querySelector('#summaryControl'),
  resultScroll: document.querySelector('#resultScroll'),
  tvSpell: document.querySelector('#tvSpell'),
  tvError: document.querySelector('#tvError'),
  tvRatio: document.querySelector('#tvRatio'),
  errorSummary: document.querySelector('#errorSummary'),
  errorList: document.querySelector('#errorList'),
  emptyView: document.querySelector('#emptyView'),
  resultSwitch: document.querySelector('#resultSwitch'),
  moreTest: document.querySelector('#moreTest'),
  finishTest: document.querySelector('#finishTest'),
  retry: document.querySelector('#retryButton'),
  toast: document.querySelector('#testToast'),
};

const state = {
  mode: new URLSearchParams(location.search).get('mode') || 'read_en_cn',
  scope: new URLSearchParams(location.search).get('scope') || 'today',
  vocabs: [],
  groups: [],
  distractorMap: new Map(),
  localAudio: new Map(),
  optionMap: new Map(),
  answers: [],
  groupIndex: 0,
  questionIndex: 0,
  selectedIndex: -1,
  answered: false,
  summaryMasked: true,
  resultMasked: true,
  audio: null,
  lottie: null,
  toastTimer: 0,
  linkSelected: null,
  linkMatched: 0,
  linkBusy: false,
  linkVoice: localStorage.getItem('shanbay.linkGame.voice') !== 'false',
  linkSfx: localStorage.getItem('shanbay.linkGame.sfx') !== 'false',
  speakRecognition: null,
};

let activeView = 'loading';

function setView(name) {
  activeView = name;
  refs.loading.hidden = name !== 'loading';
  refs.question.hidden = name !== 'question';
  refs.spell.hidden = name !== 'spell';
  refs.speak.hidden = name !== 'speak';
  refs.link.hidden = name !== 'link';
  refs.summary.hidden = name !== 'summary';
  refs.result.hidden = name !== 'result';
  refs.error.hidden = name !== 'error';
  refs.progress.hidden = !['question', 'spell', 'speak', 'link'].includes(name);
  const linkMode = name === 'link' || state.mode === 'link';
  document.querySelector('.test-toolbar').hidden = linkMode;
}

function showToast(message) {
  clearTimeout(state.toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  state.toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

function normalize(value) {
  return String(value || '').replace(/^[a-z.]+\.?\s*/i, '').replace(/[\s，。；;、,.!?！？:：()（）\-—/]/g, '').toLowerCase();
}

function normalizeSpell(value) {
  return String(value || '').trim().toLowerCase();
}

function senseText(vocab) {
  return (vocab?.senses || []).map((sense) => sense.definition_cn).filter(Boolean).join('; ');
}

function firstSense(vocab) {
  return (vocab?.senses || []).find((sense) => sense.definition_cn) || null;
}

function audioUrl(vocab) {
  return state.localAudio.get(vocab?.id) || vocab?.sound?.audio_us_urls?.[0]
    || vocab?.sound?.audio_uk_urls?.[0]
    || firstSense(vocab)?.sound?.audio_def_cn_url
    || '';
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, { cache: 'no-store', ...options });
  const text = await response.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* The caller reports the HTTP failure below. */ }
  if (!response.ok) {
    const message = json?.msg || json?.message || json?.detail || `HTTP ${response.status}`;
    throw new Error(message);
  }
  return json;
}

async function resolveMaterialBookId() {
  const current = await fetchJson(`${API_BASE}/wordsapp/user_material_books/current`);
  materialBookId = current.materialbook_id || current.materialbook?.id || '';
  if (!materialBookId) throw new Error('current material book id missing');
  return true;
}

async function loadTest() {
  const testModes = { read_en_cn: '1', read_cn_en: '3', spell: '4', listen: '2', speak: '5', link: '6' };
  const testMode = testModes[state.mode];
  await resolveMaterialBookId();
  if (!testMode) {
    throw new Error(`Unsupported runtime test mode: ${state.mode}`);
  }
  const endpoint = state.scope === 'phase'
    ? `${API_BASE}/wordsapp/vocab_test/stage_review_test`
    : `${API_BASE}/wordsapp/vocab_test/today_review_test`;
  const query = new URLSearchParams({
    material_book_id: materialBookId,
    test_mode: testMode,
    cn_definition_status: '1',
    audio_mode: '2',
  });
  if (state.scope !== 'phase') query.set('page', '1');
  const test = await fetchJson(`${endpoint}?${query}`);
  const vocabs = Array.isArray(test?.vocabs) ? test.vocabs : (Array.isArray(test?.objects) ? test.objects : []);
  if (!vocabs.length) throw new Error('No test vocab returned by the backend.');
  ShanbayApi.markSource('api');

  state.vocabs = vocabs;
  state.groups = [];
  for (let index = 0; index < vocabs.length; index += GROUP_SIZE) state.groups.push(vocabs.slice(index, index + GROUP_SIZE));
  state.distractorMap = new Map();
  state.optionMap = new Map();
  state.answers = [];
  state.groupIndex = 0;
  state.questionIndex = 0;
  state.selectedIndex = -1;
  state.answered = false;
  state.linkSelected = null;
  state.linkMatched = 0;
  state.linkBusy = false;

  if (['read_en_cn', 'read_cn_en', 'listen'].includes(state.mode)) {
    const targetIds = vocabs.map((vocab) => vocab.id).filter(Boolean);
    const distractorObjects = [];
    for (let index = 0; index < targetIds.length; index += 10) {
      const body = { material_book_id: materialBookId, target_vocab_ids: targetIds.slice(index, index + 10) };
      const generated = await fetchJson(`${API_BASE}/vocabassess/distractor/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(body),
      });
      distractorObjects.push(...(generated?.objects || []));
    }
    state.distractorMap = new Map(distractorObjects.map((item) => [item.target_vocab_id, item.distractors || []]));
  }

  if (state.mode === 'link') {
    setView('link');
    renderLinkBoard();
    return;
  }
  if (state.mode === 'spell') {
    setView('spell');
    renderSpellQuestion();
    return;
  }
  if (state.mode === 'speak') {
    renderSpeakQuestion();
    return;
  }
  setView('question');
  renderQuestion();
}

function currentVocab() {
  return state.groups[state.groupIndex]?.[state.questionIndex] || null;
}

function currentGroup() {
  return state.groups[state.groupIndex] || [];
}

function shuffle(values) {
  const result = values.slice();
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function optionsFor(vocab) {
  if (state.optionMap.has(vocab.id)) return state.optionMap.get(vocab.id);
  const wordMode = state.mode === 'read_cn_en';
  const correctSense = firstSense(vocab);
  const correctOption = {
    text: wordMode ? (vocab.word || '') : (correctSense?.definition_cn || senseText(vocab) || '\u6682\u65e0\u91ca\u4e49'),
    pos: wordMode ? '' : (correctSense?.pos || ''),
    correct: true,
    fixed: false,
    target: true,
  };
  const distractors = (state.distractorMap.get(vocab.id) || []).map((item) => {
    const sense = firstSense(item);
    return {
      text: wordMode ? (item.word || '') : (sense?.definition_cn || senseText(item) || item.word || '\u6682\u65e0\u91ca\u4e49'),
      pos: wordMode ? '' : (sense?.pos || ''),
      correct: false,
      fixed: false,
      target: false,
    };
  });
  // Runtime evidence shows three definition/word rows. The candidate pool
  // includes the target and the three API distractors; the target may or may
  // not appear among the three visible rows.
  const candidates = shuffle([correctOption, ...distractors]).slice(0, 3);
  const noneIsCorrect = !candidates.some((option) => option.correct);
  const options = [
    ...candidates,
    { text: '\u4ee5\u4e0a3\u4e2a\u90fd\u4e0d\u5bf9', pos: '', correct: noneIsCorrect, fixed: true, noneAnswer: true },
    { text: '\u4e0d\u786e\u5b9a', pos: '', correct: false, fixed: true, uncertain: true },
  ];
  state.optionMap.set(vocab.id, options);
  return options;
}

function renderProgress() {
  const total = state.vocabs.length || 1;
  const correct = state.answers.filter((answer) => answer?.result === 'correct').length;
  const wrong = state.answers.filter((answer) => answer?.result === 'wrong').length;
  const answered = correct + wrong;
  const correctPercent = (correct / total) * 100;
  const wrongPercent = (wrong / total) * 100;
  refs.barRight.style.width = `${correctPercent}%`;
  refs.barWrong.style.width = `${wrongPercent}%`;
  refs.barTodo.style.width = `${Math.max(0, 100 - correctPercent - wrongPercent)}%`;
  refs.progress.setAttribute('aria-valuenow', String(answered));
  refs.progress.setAttribute('aria-valuemax', String(total));
}

function renderQuestion() {
  if (state.mode === 'spell') {
    setView('spell');
    renderSpellQuestion();
    return;
  }
  if (state.mode === 'link') {
    setView('link');
    renderLinkBoard();
    return;
  }
  if (state.mode === 'speak') {
    renderSpeakQuestion();
    return;
  }
  renderChoiceQuestion();
}

function renderChoiceQuestion() {
  const vocab = currentVocab();
  if (!vocab) {
    renderSummary();
    return;
  }
  setView('question');
  state.selectedIndex = -1;
  state.answered = false;
  const wordMode = state.mode === 'read_cn_en';
  const listenMode = state.mode === 'listen';
  refs.question.classList.toggle('is-listen', listenMode);
  refs.tvWord.textContent = wordMode ? (senseText(vocab) || '') : (vocab.word || '');
  refs.tvWord.classList.toggle('is-cn-target', wordMode);
  refs.tvIpa.textContent = wordMode || listenMode ? '' : (vocab.sound?.ipa_us || vocab.sound?.ipa_uk || '');
  refs.tvIpa.hidden = wordMode || listenMode;
  refs.audio.hidden = wordMode;
  if (listenMode) setTimeout(() => playVocab(vocab, true), 180);
  refs.textAnswer.hidden = true;
  refs.textAnswer.textContent = '';
  refs.next.hidden = true;
  refs.answers.innerHTML = '';

  const options = optionsFor(vocab);
  options.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `answer-root${option.fixed ? ' is-fixed' : ''}`;
    button.dataset.answerIndex = String(index);
    button.dataset.androidId = 'com.shanbay.sentence:id/answer_root';
    button.setAttribute('aria-label', option.text);
    button.classList.toggle('is-word-choice', state.mode === 'read_cn_en');
    button.innerHTML = `
      <span class="answer-pos">${escapeHtml(option.pos || '')}</span>
      <span class="answer-sense">${escapeHtml(option.text)}</span>
      <span class="answer-status-slot"></span>
    `;
    button.addEventListener('click', () => selectAnswer(index));
    refs.answers.appendChild(button);
  });
  renderProgress();
  refs.questionScroll.scrollTop = 0;
}

function normalizeSpokenText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z' -]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderSpeakQuestion() {
  const vocab = currentVocab();
  if (!vocab) {
    renderSummary();
    return;
  }
  setView('speak');
  state.answered = false;
  state.selectedIndex = -1;
  const sense = firstSense(vocab);
  refs.speakSense.textContent = `${sense?.pos ? `${sense.pos} ` : ''}${senseText(vocab)}`;
  refs.speakTip.textContent = '\u70b9\u51fb\u9ea6\u514b\u98ce\uff0c\u7528\u82f1\u6587\u8bfb\u51fa\u8fd9\u4e2a\u91ca\u4e49\u5bf9\u5e94\u7684\u5355\u8bcd';
  refs.speakRecord.classList.remove('is-recording');
  refs.speakRecord.disabled = false;
  refs.speakRecord.querySelector('span').textContent = '\u70b9\u51fb\u5f00\u59cb\u6717\u8bfb';
  refs.speakResult.hidden = true;
  refs.speakTarget.textContent = '';
  refs.speakTranscript.textContent = '';
  refs.speakNext.hidden = true;
  renderProgress();
}

function finishSpeakAnswer(transcript) {
  if (state.answered) return;
  const vocab = currentVocab();
  if (!vocab) return;
  const spoken = normalizeSpokenText(transcript);
  const target = normalizeSpokenText(vocab.word);
  const tokens = spoken.split(' ').filter(Boolean);
  const correct = Boolean(target) && (spoken.includes(target)
    || tokens.some((token) => token === target || token.replace(/s$/, '') === target.replace(/s$/, '')));
  state.answered = true;
  const record = { vocabId: vocab.id, vocab, selectedText: transcript || '', result: correct ? 'correct' : 'wrong' };
  const previousAnswerIndex = state.answers.findIndex((answer) => answer?.vocabId === vocab.id);
  if (previousAnswerIndex >= 0) state.answers[previousAnswerIndex] = record;
  else state.answers.push(record);
  refs.speakRecord.disabled = true;
  refs.speakRecord.classList.remove('is-recording');
  refs.speakRecord.querySelector('span').textContent = correct ? '\u56de\u7b54\u6b63\u786e' : '\u5df2\u5b8c\u6210';
  refs.speakTarget.textContent = vocab.word;
  refs.speakTranscript.textContent = transcript
    ? `\u8bc6\u522b\u7ed3\u679c\uff1a${transcript}`
    : '\u672a\u8bc6\u522b\u5230\u8bed\u97f3';
  refs.speakResult.hidden = false;
  refs.speakNext.hidden = false;
  renderProgress();
}

function startSpeakRecognition() {
  if (state.answered) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    refs.speakTip.textContent = '\u5f53\u524d\u6d4f\u89c8\u5668\u4e0d\u652f\u6301\u8bed\u97f3\u8bc6\u522b\uff0c\u8bf7\u4f7f\u7528 Chrome \u5e76\u5141\u8bb8\u9ea6\u514b\u98ce\u6743\u9650';
    void 0;
    return;
  }
  try {
    state.speakRecognition?.abort();
  } catch {}
  const recognition = new Recognition();
  state.speakRecognition = recognition;
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;
  let transcript = '';
  refs.speakRecord.disabled = true;
  refs.speakRecord.classList.add('is-recording');
  refs.speakRecord.querySelector('span').textContent = '\u6b63\u5728\u542c\u2026';
  refs.speakTip.textContent = '\u8bf7\u8bf4\u51fa\u5355\u8bcd';
  recognition.onresult = (event) => {
    transcript = [...event.results].map((result) => result[0]?.transcript || '').join(' ').trim();
    refs.speakTip.textContent = transcript ? `\u6b63\u5728\u8bc6\u522b\uff1a${transcript}` : '\u6b63\u5728\u542c\u2026';
    if ([...event.results].some((result) => result.isFinal)) finishSpeakAnswer(transcript);
  };
  recognition.onerror = (event) => {
    refs.speakRecord.disabled = false;
    refs.speakRecord.classList.remove('is-recording');
    refs.speakRecord.querySelector('span').textContent = '\u91cd\u65b0\u5f00\u59cb\u6717\u8bfb';
    refs.speakTip.textContent = event.error === 'not-allowed'
      ? '\u9ea6\u514b\u98ce\u6743\u9650\u672a\u5f00\u542f\uff0c\u8bf7\u5141\u8bb8\u540e\u91cd\u8bd5'
      : '\u8bed\u97f3\u8bc6\u522b\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5';
  };
  recognition.onend = () => {
    if (!state.answered) {
      refs.speakRecord.disabled = false;
      refs.speakRecord.classList.remove('is-recording');
      refs.speakRecord.querySelector('span').textContent = '\u91cd\u65b0\u5f00\u59cb\u6717\u8bfb';
    }
  };
  try {
    recognition.start();
  } catch {
    refs.speakRecord.disabled = false;
    refs.speakRecord.classList.remove('is-recording');
    refs.speakRecord.querySelector('span').textContent = '\u91cd\u65b0\u5f00\u59cb\u6717\u8bfb';
  }
}

function renderSpellQuestion() {
  const vocab = currentVocab();
  if (!vocab) {
    renderSummary();
    return;
  }
  state.answered = false;
  state.selectedIndex = -1;
  refs.spellInput.value = '';
  refs.spellInput.readOnly = false;
  refs.spellInput.classList.remove('is-correct', 'is-wrong');
  const sense = firstSense(vocab);
  refs.spellSense.textContent = `${sense?.pos ? `${sense.pos} ` : ''}${senseText(vocab)}`;
  renderProgress();
  setTimeout(() => refs.spellInput.focus(), 60);
}

function submitSpell(event) {
  event?.preventDefault();
  if (state.answered) return;
  const vocab = currentVocab();
  if (!vocab) return;
  const typed = refs.spellInput.value.trim();
  if (!typed) {
    void 0;
    return;
  }
  state.answered = true;
  refs.spellInput.readOnly = true;
  const correct = normalizeSpell(typed) === normalizeSpell(vocab.word);
  refs.spellInput.classList.add(correct ? 'is-correct' : 'is-wrong');
  const record = { vocabId: vocab.id, vocab, selectedText: typed, result: correct ? 'correct' : 'wrong' };
  const previousAnswerIndex = state.answers.findIndex((answer) => answer?.vocabId === vocab.id);
  if (previousAnswerIndex >= 0) state.answers[previousAnswerIndex] = record;
  else state.answers.push(record);
  if (!correct) {
    const sense = firstSense(vocab);
    refs.spellSense.textContent = `\u6b63\u786e\u7b54\u6848\uff1a${vocab.word}  ${sense?.pos || ''} ${senseText(vocab)}`;
  }
  renderProgress();
  setTimeout(goNext, correct ? 420 : 1100);
}

function renderLinkBoard() {
  state.linkSelected = null;
  state.linkMatched = 0;
  state.linkBusy = false;
  refs.linkProgress.textContent = `0 / ${state.vocabs.length}`;
  const cards = [];
  state.vocabs.forEach((vocab) => {
    const sense = firstSense(vocab);
    cards.push({ id: vocab.id, kind: 'word', text: vocab.word || '', pos: '' });
    cards.push({ id: vocab.id, kind: 'sense', text: sense?.definition_cn || senseText(vocab) || '', pos: sense?.pos || '' });
  });
  refs.linkBoard.innerHTML = shuffle(cards).map((card, index) => `
    <button class="link-card ${card.kind}" type="button" data-link-id="${escapeHtml(card.id)}" data-link-kind="${card.kind}" style="--tilt:${(index % 5 - 2) * 0.35}deg" data-android-id="com.shanbay.sentence:id/item_content">
      ${card.kind === 'sense' ? `<span class="link-pos">${escapeHtml(card.pos)}</span>` : ''}
      <span>${escapeHtml(card.text)}</span>
    </button>
  `).join('');
  refs.linkBoard.querySelectorAll('.link-card').forEach((button) => button.addEventListener('click', () => selectLinkCard(button)));
}

function selectLinkCard(button) {
  if (state.linkBusy || button.classList.contains('is-match')) return;
  const selected = state.linkSelected;
  if (!selected) {
    state.linkSelected = button;
    button.classList.add('is-selected');
    return;
  }
  if (selected === button) {
    button.classList.remove('is-selected');
    state.linkSelected = null;
    return;
  }
  if (selected.dataset.linkKind === button.dataset.linkKind) {
    selected.classList.remove('is-selected');
    state.linkSelected = button;
    button.classList.add('is-selected');
    return;
  }
  state.linkBusy = true;
  button.classList.add('is-selected');
  if (selected.dataset.linkId !== button.dataset.linkId) {
    selected.classList.add('is-error');
    button.classList.add('is-error');
    setTimeout(() => {
      selected.classList.remove('is-selected', 'is-error');
      button.classList.remove('is-selected', 'is-error');
      state.linkSelected = null;
      state.linkBusy = false;
    }, 520);
    return;
  }
  const vocab = state.vocabs.find((item) => item.id === selected.dataset.linkId);
  selected.classList.add('is-match');
  button.classList.add('is-match');
  selected.classList.remove('is-selected');
  button.classList.remove('is-selected');
  state.linkSelected = null;
  state.linkMatched += 1;
  refs.linkProgress.textContent = `${state.linkMatched} / ${state.vocabs.length}`;
  if (vocab) {
    if (state.linkVoice) playVocab(vocab);
    const record = { vocabId: vocab.id, vocab, selectedText: vocab.word, result: 'correct' };
    if (!state.answers.some((answer) => answer?.vocabId === vocab.id)) state.answers.push(record);
  }
  setTimeout(() => {
    state.linkBusy = false;
    if (state.linkMatched === state.vocabs.length) {
      state.answered = true;
      void 0;
      setTimeout(renderResult, 720);
    }
  }, 180);
}

function answerCurrent(index) {
  return state.answers.find((answer) => answer?.vocabId === currentVocab()?.id) || null;
}

function selectAnswer(index) {
  if (state.answered) return;
  const vocab = currentVocab();
  if (!vocab) return;
  const options = optionsFor(vocab);
  const selected = options[index];
  if (!selected) return;

  state.selectedIndex = index;
  state.answered = true;
  const result = selected.correct ? 'correct' : 'wrong';
  const previousAnswerIndex = state.answers.findIndex((answer) => answer?.vocabId === vocab.id);
  const record = { vocabId: vocab.id, vocab, selectedIndex: index, selectedText: selected.text, result, uncertain: Boolean(selected.uncertain) };
  if (previousAnswerIndex >= 0) state.answers[previousAnswerIndex] = record;
  else state.answers.push(record);

  const correctOption = options.find((option) => option.correct);
  const revealedOptions = options.map((option) => ({ ...option }));
  const noneIndex = revealedOptions.findIndex((option) => option.noneAnswer);
  const correctCandidateIndex = revealedOptions.findIndex((option) => option.correct);
  if (result === 'wrong' && correctOption && !correctOption.noneAnswer) {
    if (correctCandidateIndex < 0 && noneIndex >= 0) {
      revealedOptions[noneIndex] = { ...correctOption, revealed: true };
    } else if (noneIndex >= 0) {
      revealedOptions[noneIndex].hiddenAfterAnswer = true;
    }
  }

  [...refs.answers.children].forEach((button, buttonIndex) => {
    const option = revealedOptions[buttonIndex];
    const statusSlot = button.querySelector('.answer-status-slot');
    if (option.hiddenAfterAnswer) {
      button.hidden = true;
      button.disabled = true;
      return;
    }
    if (option.text !== options[buttonIndex].text || option.pos !== options[buttonIndex].pos) {
      button.querySelector('.answer-pos').textContent = option.pos || '';
      button.querySelector('.answer-sense').textContent = option.text;
    }
    if (option.correct) {
      button.classList.add('is-correct');
      statusSlot.innerHTML = `<img class="answer-status" src="${CORRECT_ICON}" alt="correct answer">`;
    } else if (buttonIndex === index) {
      button.classList.add(selected.uncertain ? 'is-uncertain' : 'is-wrong');
      statusSlot.innerHTML = `<img class="answer-status" src="${WRONG_ICON}" alt="wrong answer">`;
    } else {
      button.classList.add('is-muted');
    }
    button.disabled = true;
  });

  refs.textAnswer.textContent = correctOption?.text ? `${correctOption.pos ? `${correctOption.pos} ` : ''}${correctOption.text}` : '';
  refs.textAnswer.hidden = false;
  refs.next.hidden = false;
  renderProgress();
}

function goNext() {
  if (!state.answered) return;
  const group = currentGroup();
  if (state.questionIndex + 1 < group.length) {
    state.questionIndex += 1;
    renderQuestion();
    return;
  }
  renderSummary();
}

function renderSummary() {
  setView('summary');
  const group = currentGroup();
  refs.summaryList.innerHTML = group.map((vocab) => summaryRow(vocab, state.summaryMasked)).join('');
  refs.summaryControl.textContent = state.groupIndex + 1 < state.groups.length ? '下一组' : '完成';
  refs.summaryList.querySelectorAll('[data-audio-vocab]').forEach((button) => {
    button.addEventListener('click', () => playVocab(group.find((vocab) => vocab.id === button.dataset.audioVocab)));
  });
}

function summaryRow(vocab, masked) {
  return `
    <div class="summary-row${masked ? ' is-masked' : ''}" data-android-id="com.shanbay.sentence:id/container_words">
      <div class="summary-word-line">
        <span class="summary-word" data-android-id="com.shanbay.sentence:id/tv_word">${escapeHtml(vocab.word)}</span>
        <button class="summary-audio" type="button" data-audio-vocab="${escapeHtml(vocab.id)}" aria-label="单词发音" data-android-id="com.shanbay.sentence:id/iv_audio">
          <img src="${AUDIO_ICON}" alt="">
        </button>
      </div>
      <div class="summary-definition" data-android-id="com.shanbay.sentence:id/layout_sense">${escapeHtml(senseText(vocab) || '暂无释义')}</div>
    </div>
  `;
}

function toggleSummaryMask() {
  state.summaryMasked = !state.summaryMasked;
  refs.summarySwitch.classList.toggle('is-on', state.summaryMasked);
  refs.summarySwitch.setAttribute('aria-pressed', String(state.summaryMasked));
  refs.summaryList.querySelectorAll('.summary-row').forEach((row) => row.classList.toggle('is-masked', state.summaryMasked));
}

function continueGroup() {
  if (state.groupIndex + 1 < state.groups.length) {
    state.groupIndex += 1;
    state.questionIndex = 0;
    renderQuestion();
    return;
  }
  renderResult();
}

function renderResult() {
  setView('result');
  const total = state.vocabs.length;
  const wrongAnswers = state.answers.filter((answer) => answer?.result === 'wrong');
  const correctCount = state.answers.filter((answer) => answer?.result === 'correct').length;
  const ratio = total ? (correctCount / total) * 100 : 0;
  refs.tvSpell.textContent = String(total);
  refs.tvError.textContent = String(wrongAnswers.length);
  refs.tvRatio.textContent = `${ratio.toFixed(1)}%`;
  refs.tvRatio.setAttribute('aria-label', `本次正确率：${ratio.toFixed(1)}%`);

  const hasWrong = wrongAnswers.length > 0;
  refs.errorSummary.hidden = !hasWrong;
  refs.emptyView.hidden = hasWrong;
  refs.errorList.innerHTML = wrongAnswers.map((answer) => summaryRow(answer.vocab, state.resultMasked)).join('');
  refs.errorList.querySelectorAll('[data-audio-vocab]').forEach((button) => {
    button.addEventListener('click', () => playVocab(state.vocabs.find((vocab) => vocab.id === button.dataset.audioVocab)));
  });
  refs.resultScroll.scrollTop = 0;
  startPraiseAnimation();
}

function startPraiseAnimation() {
  if (!window.lottie || state.lottie) return;
  try {
    state.lottie = window.lottie.loadAnimation({
      container: document.querySelector('#lavPraise'),
      renderer: 'svg',
      loop: false,
      autoplay: true,
      path: '/apk-resources/assets/anim/goodjob_light.json',
    });
  } catch {
    // The DOM keeps the real header assets visible if the animation cannot load.
  }
}

function toggleResultMask() {
  state.resultMasked = !state.resultMasked;
  refs.resultSwitch.classList.toggle('is-on', state.resultMasked);
  refs.resultSwitch.setAttribute('aria-pressed', String(state.resultMasked));
  refs.errorList.querySelectorAll('.summary-row').forEach((row) => row.classList.toggle('is-masked', state.resultMasked));
}

function playVocab(vocab, silent = false) {
  if (!vocab) return;
  const url = audioUrl(vocab);
  if (!url) {
    void 0;
    return;
  }
  if (!state.audio) state.audio = new Audio();
  state.audio.pause();
  state.audio.src = url;
  state.audio.play().catch(() => { if (!silent) void 0; });
}

function showError(error) {
  setView('error');
  refs.errorMessage.textContent = error?.message || '加载失败，请点击重新加载。';
}

async function loadLocalAudioManifest() {
  try {
    const response = await fetch('/audio-cache/test-words/manifest.json', { cache: 'no-store' });
    if (!response.ok) return;
    const manifest = await response.json();
    state.localAudio = new Map(Object.entries(manifest).map(([id, item]) => [id, item.path]));
  } catch {
    state.localAudio = new Map();
  }
}

async function boot() {
  ShanbayApi.markSource('loading');
  setView('loading');
  try {
    await loadLocalAudioManifest();
    await loadTest();
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.message });
    showError(error);
  }
}

document.querySelector('#vocabWord').addEventListener('click', () => { if (state.mode !== 'read_cn_en') playVocab(currentVocab()); });
document.querySelector('#ivAudio').addEventListener('click', (event) => {
  event.stopPropagation();
  playVocab(currentVocab());
});
refs.next.addEventListener('click', goNext);
refs.speakRecord.addEventListener('click', startSpeakRecognition);
refs.speakNext.addEventListener('click', goNext);
document.querySelector('#summarySwitchWrap').addEventListener('click', toggleSummaryMask);
refs.summaryControl.addEventListener('click', continueGroup);
document.querySelector('#resultSwitchWrap').addEventListener('click', toggleResultMask);
refs.moreTest.addEventListener('click', () => { window.location.reload(); });
refs.finishTest.addEventListener('click', () => { window.location.href = './index.html'; });
refs.retry.addEventListener('click', boot);
refs.spellForm.addEventListener('submit', submitSpell);
refs.spellSubmit.addEventListener('click', submitSpell);
refs.spellPlay.addEventListener('click', () => playVocab(currentVocab()));
refs.spellTip.addEventListener('click', () => {
  const vocab = currentVocab();
  if (!vocab?.word) return;
  const hint = `${vocab.word[0]}${'_'.repeat(Math.max(0, vocab.word.length - 1))}`;
  void 0;
});
function applyLinkSettings() {
  refs.linkVoiceSwitch.classList.toggle('is-on', state.linkVoice);
  refs.linkVoiceSwitch.setAttribute('aria-checked', String(state.linkVoice));
  refs.linkSfxSwitch.classList.toggle('is-on', state.linkSfx);
  refs.linkSfxSwitch.setAttribute('aria-checked', String(state.linkSfx));
}
function closeLinkSettings() {
  refs.linkSettingsPanel.hidden = true;
  refs.linkSettingsDismiss.hidden = true;
}
refs.linkSettings.addEventListener('click', (event) => {
  event.stopPropagation();
  const open = refs.linkSettingsPanel.hidden;
  refs.linkSettingsPanel.hidden = !open;
  refs.linkSettingsDismiss.hidden = !open;
});
refs.linkSettingsDismiss.addEventListener('click', closeLinkSettings);
refs.linkVoiceSwitch.addEventListener('click', () => {
  state.linkVoice = !state.linkVoice;
  localStorage.setItem('shanbay.linkGame.voice', String(state.linkVoice));
  applyLinkSettings();
});
refs.linkSfxSwitch.addEventListener('click', () => {
  state.linkSfx = !state.linkSfx;
  localStorage.setItem('shanbay.linkGame.sfx', String(state.linkSfx));
  applyLinkSettings();
});
refs.linkSwitchClassic.addEventListener('click', () => {
  closeLinkSettings();
  refs.linkSwitchConfirm.hidden = false;
});
refs.linkConfirmCancel.addEventListener('click', () => { refs.linkSwitchConfirm.hidden = true; });
refs.linkConfirmOk.addEventListener('click', () => { window.location.href = './test-entry.html'; });
applyLinkSettings();
refs.linkBack.addEventListener('click', () => { window.location.href = './test-entry.html'; });

boot();

  return () => {
    environment.cleanup();
  };
}
