// Generated from the reverse-engineered study.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface StudyControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountStudyController(root: HTMLElement, controllerOptions: StudyControllerOptions): () => void {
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

﻿const app = document.querySelector('#studyApp');
const detailState = document.querySelector('#detailState');
const finishState = document.querySelector('#finishState');
const finishSummary = document.querySelector('.finish-summary');
const toast = document.querySelector('#toast');
const promptRead = document.querySelector('#promptRead');
const revealButton = document.querySelector('#revealButton');
const hintState = document.querySelector('#hintState');
const answerUnknown = document.querySelector('.answer-button--unknown');
const answerKnown = document.querySelector('.answer-button--known');
const finishCheckinButton = document.querySelector('#finishCheckinButton');
const detailScroll = document.querySelector('.study-detail');
const shanbayDefinition = document.querySelector('#shanbayDefinition');
const collinsDefinition = document.querySelector('#collinsDefinition');
const shanbayTab = document.querySelector('#shanbayTab');
const collinsTab = document.querySelector('#collinsTab');
const spellState = document.querySelector('#spellState');
const spellInput = document.querySelector('#spellInput');
const spellDefinition = document.querySelector('#spellDefinition');
const spellTextContent = document.querySelector('#spellTextContent');
const spellTextTranslation = document.querySelector('#spellTextTranslation');
const spellPhoneticCard = document.querySelector('#spellPhoneticCard');
const spellPhonetic = document.querySelector('#spellPhonetic');
const spellSpaceTip = document.querySelector('.spell-space-tip');
const spellError = document.querySelector('#spellError');
const spellHint1 = document.querySelector('#spellHint1');
const spellHint2 = document.querySelector('#spellHint2');
const spellHint3 = document.querySelector('#spellHint3');
const spellHint2Word = document.querySelector('#spellHint2Word');
const spellCorrectAnswer = document.querySelector('#spellCorrectAnswer');
const spellYourAnswer = document.querySelector('#spellYourAnswer');
const spellHint = document.querySelector('#spellHint');
const spellSubmit = document.querySelector('#spellSubmit');
const spellResult = document.querySelector('#spellResult');
const spellResultTitle = document.querySelector('#spellResultTitle');
const spellResultAnswer = document.querySelector('#spellResultAnswer');
const spellContinue = document.querySelector('#spellContinue');
const spellWordState = document.querySelector('#spellWordState');
const spellWordInput = document.querySelector('#spellWordInput');
const spellWordDiff = document.querySelector('#spellWordDiff');
const spellWordPhoneticCard = document.querySelector('#spellWordPhoneticCard');
const spellWordPhonetic = document.querySelector('#spellWordPhonetic');
const spellWordSenses = document.querySelector('#spellWordSenses');
const spellWordReveal = document.querySelector('#spellWordReveal');
const spellWordHint = document.querySelector('#spellWordHint');
const spellWordPlay = document.querySelector('#spellWordPlay');
const spellWordSubmit = document.querySelector('#spellWordSubmit');
const spellWordPad = document.querySelector('#spellWordPad');
const spellWordPadHandle = document.querySelector('#spellWordPadHandle');
const spellWordPadDelete = document.querySelector('#spellWordPadDelete');
const spellWordPadHint = document.querySelector('#spellWordPadHint');
const spellWordPadSubmit = document.querySelector('#spellWordPadSubmit');
let timer = 0;
let studyWords = [];
let currentIndex = 0;
const POKEDEX_CATEGORY_ID = new URLSearchParams(location.search).get('pokedex') || '';
let pokedexStudyStats = null;
let spellJudged = false;
let spellHintLevel = 0;
let spellCurrentWord = '';
let spellWordHintUsed = false;
let spellWordJudged = false;
let examExpanded = false;
let spellWordAdvanceTimer = 0;
let spellWordPadPositionLoaded = false;
const SPELL_WORD_PAD_STORAGE_KEY = 'shanbei.spellWordPadFraction.v1';
let wordAudioUrl = '';
let exampleAudioUrl = '';
let collinsExampleAudioUrl = '';
let wordLocalAudioUrl = '';
let exampleLocalAudioUrl = '';
let wordAudioUs = '';
let wordAudioUk = '';
let exampleAudioUs = '';
let exampleAudioUk = '';
let audioManifest = new Map();
let activeAudio = null;
let audioPlaybackGeneration = 0;
let audioUnlockAttempted = false;
let pendingAutoPlayEntries = null;
const SILENT_AUDIO_DATA = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const hintedWords = new Set();
let studySyncBookId = '';
let studySyncDate = '';
let studySyncLearningTime = 0;
let studySyncStartedAt = 0;
let studySyncDirty = false;
let studySyncRevision = 0;
let studySyncTimer = 0;
let studySyncInFlight = null;

const STUDY_SETTINGS_KEY = 'shanbei.study.settings.v1';
const LEARNING_SETTINGS_KEY = 'shanbay.learningSettings.v1';
const DETAIL_DICTIONARY_KEY = 'shanbei.study.detailDictionary.v1';
let collinsAccessEnabled = null;
let collinsCurrentHasData = false;
const DEFAULT_STUDY_SETTINGS = Object.freeze({
  handMode: 'both',
  studyMode: 'read',
  spellMode: 'word',
  swipeSpell: true,
  audioType: 'us',
  wordAutoPlay: true,
  exampleAutoPlay: true,
  fontSize: 1,
  fontStyle: 'default',
  studyOrder: 'review',
});
const FONT_SIZE_LABELS = ['\u7a0d\u5c0f', '\u9ed8\u8ba4\u5927\u5c0f', '\u7a0d\u5927', '\u5927'];
const FONT_SIZE_SCALES = [0.9, 1, 1.05, 1.1];
const quickMenu = document.querySelector('#studyQuickMenu');
const settingsBackdrop = document.querySelector('#studySettingsBackdrop');
const learningSettings = document.querySelector('#studyLearningSettings');
const fontSizeSheet = document.querySelector('#studyFontSizeSheet');
const fontSizeSlider = document.querySelector('#studyFontSizeSlider');
const fontSizeCurrent = document.querySelector('#studyFontSizeCurrent');
const studyMoreButton = document.querySelector('#studyMoreButton');
const studyCollectButton = document.querySelector('#studyCollectButton');
const studyBackButton = document.querySelector('#studyBackButton');
const studyLeaveDialog = document.querySelector('#studyLeaveDialog');
const studyLeaveBackdrop = document.querySelector('#studyLeaveBackdrop');
const studyStayButton = document.querySelector('#studyStayButton');
const studyLeaveButton = document.querySelector('#studyLeaveButton');
const schedulerActions = document.querySelector('#schedulerActions');
const schedulerUnscheduled = document.querySelector('#schedulerUnscheduled');
const schedulerUnscheduledIcon = document.querySelector('#schedulerUnscheduledIcon');
const schedulerUnscheduledText = document.querySelector('#schedulerUnscheduledText');
const appletOrderSheet = document.querySelector('#studyAppletOrderSheet');
const appletOrderList = document.querySelector('#studyAppletOrderList');
const appletOrderReset = document.querySelector('#studyAppletOrderReset');
const COLLECTION_COLLECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_study_setting_collected.webp';
const COLLECTION_UNCOLLECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_study_setting_uncollected.webp';
// Native capture: POST/DELETE wordscollection/words?book_type=0 with business_id 6.
const COLLECTION_BUSINESS_ID = 6;
const collectionStates = new Map();
let collectionCheckToken = 0;
let collectionBusy = false;

function parseStoredSettings(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}
function applyLearningSettingsToStudy(base, learning) {
  if (!learning) return base;
  return {
    ...base,
    handMode: learning.buttonMode === 'single' ? 'single' : 'both',
    studyMode: learning.spellMode ? 'spell' : 'read',
    swipeSpell: typeof learning.swipeSpell === 'boolean' ? learning.swipeSpell : base.swipeSpell,
    audioType: learning.audioType === 'uk' ? 'uk' : 'us',
    wordAutoPlay: typeof learning.wordAutoPlay === 'boolean' ? learning.wordAutoPlay : base.wordAutoPlay,
    exampleAutoPlay: typeof learning.exampleAutoPlay === 'boolean' ? learning.exampleAutoPlay : base.exampleAutoPlay,
    fontStyle: learning.fontStyle === 'exam' ? 'exam' : 'default',
    studyOrder: ['review', 'new', 'mix'].includes(learning.studyOrder) ? learning.studyOrder : base.studyOrder,
  };
}

function detailDictionaryPreference() {
  return localStorage.getItem(DETAIL_DICTIONARY_KEY) || 'detail_past_exam';
}
function saveDetailDictionaryPreference(mode) {
  try {
    localStorage.setItem(DETAIL_DICTIONARY_KEY, mode === 'collins' ? 'detail_collins' : 'detail_past_exam');
  } catch {
    // Browser persistence is a host capability.
  }
}
function collinsChineseEnabled() {
  const learning = parseStoredSettings(LEARNING_SETTINGS_KEY);
  return learning?.collinsDict !== 'en';
}
async function loadCollinsAccess() {
  // Local-port policy: all captured Collins data is available. Never inherit
  // subscription or trial state from the source account.
  collinsAccessEnabled = true;
}

function normalizeStudySettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  const allowed = {
    handMode: new Set(['single', 'both']),
    studyMode: new Set(['read', 'spell']),
    spellMode: new Set(['word', 'example']),
    audioType: new Set(['uk', 'us']),
    fontStyle: new Set(['default', 'exam']),
    studyOrder: new Set(['review', 'new', 'mix']),
  };
  const next = { ...DEFAULT_STUDY_SETTINGS };
  Object.entries(allowed).forEach(([key, values]) => {
    if (values.has(source[key])) next[key] = source[key];
  });
  ['swipeSpell', 'wordAutoPlay', 'exampleAutoPlay'].forEach((key) => {
    if (typeof source[key] === 'boolean') next[key] = source[key];
  });
  const fontSize = Number(source.fontSize);
  if (Number.isInteger(fontSize) && fontSize >= 0 && fontSize <= 3) next.fontSize = fontSize;
  return next;
}

function loadStudySettings() {
  const study = parseStoredSettings(STUDY_SETTINGS_KEY);
  const learning = parseStoredSettings(LEARNING_SETTINGS_KEY);
  let next = normalizeStudySettings(study);
  const studyUpdatedAt = Number(study?.updatedAt || 0);
  const learningUpdatedAt = Number(learning?.updatedAt || 0);
  if (learning && (!study || learningUpdatedAt > studyUpdatedAt)) {
    next = normalizeStudySettings(applyLearningSettingsToStudy(next, learning));
  }
  return next;
}

let studySettings = loadStudySettings();

function saveStudySettings() {
  try {
    const updatedAt = Date.now();
    localStorage.setItem(STUDY_SETTINGS_KEY, JSON.stringify({ ...studySettings, updatedAt }));
    const learning = parseStoredSettings(LEARNING_SETTINGS_KEY) || {};
    localStorage.setItem(LEARNING_SETTINGS_KEY, JSON.stringify({
      ...learning,
      spellMode: studySettings.studyMode === 'spell',
      swipeSpell: Boolean(studySettings.swipeSpell),
      wordAutoPlay: Boolean(studySettings.wordAutoPlay),
      exampleAutoPlay: Boolean(studySettings.exampleAutoPlay),
      audioType: studySettings.audioType === 'uk' ? 'uk' : 'us',
      buttonMode: studySettings.handMode === 'single' ? 'single' : 'both',
      fontStyle: studySettings.fontStyle === 'exam' ? 'exam' : 'default',
      studyOrder: ['review', 'new', 'mix'].includes(studySettings.studyOrder) ? studySettings.studyOrder : 'review',
      updatedAt,
    }));
  } catch {
    // Browser persistence is a host capability; the live UI still updates.
  }
}

function refreshSelectedAudioUrls() {
  const preferUk = studySettings.audioType === 'uk';
  wordAudioUrl = wordLocalAudioUrl || (preferUk ? (wordAudioUk || wordAudioUs) : (wordAudioUs || wordAudioUk));
  exampleAudioUrl = exampleLocalAudioUrl || (preferUk ? (exampleAudioUk || exampleAudioUs) : (exampleAudioUs || exampleAudioUk));
}

function selectedIpa(item) {
  if (!item) return '';
  return formatIpa(studySettings.audioType === 'uk' ? (item.ipaUk || item.ipaUs) : (item.ipaUs || item.ipaUk));
}

function refreshWordIpa() {
  const item = studyWords[currentIndex];
  if (!item) return;
  const ipa = selectedIpa(item);
  setText('.audio-row > span', ipa);
  setText('#detailState [data-android-id$="tv_ipa"]', ipa);
}

function applyStudySettings() {
  const previousStudyMode = app.dataset.studyMode;
  const previousSpellMode = app.dataset.spellMode;
  app.dataset.handMode = studySettings.handMode;
  app.dataset.studyMode = studySettings.studyMode;
  app.dataset.spellMode = studySettings.spellMode;
  app.dataset.fontStyle = studySettings.fontStyle;
  app.dataset.studyOrder = studySettings.studyOrder;
  app.style.setProperty('--study-font-scale', String(FONT_SIZE_SCALES[studySettings.fontSize]));
  document.querySelectorAll('.study-radio[data-setting][data-value]').forEach((button) => {
    const selected = studySettings[button.dataset.setting] === button.dataset.value;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-checked', String(selected));
  });
  document.querySelectorAll('.study-switch[data-setting]').forEach((button) => {
    button.setAttribute('aria-checked', String(Boolean(studySettings[button.dataset.setting])));
  });
  const spellSelected = studySettings.studyMode === 'spell';
  app.classList.toggle('is-spell', spellSelected);
  document.querySelector('#spellModeRow').hidden = !spellSelected;
  document.querySelector('#spellModeLine').hidden = !spellSelected;
  document.querySelector('#swipeSpellRow').hidden = spellSelected;
  fontSizeSlider.value = String(studySettings.fontSize);
  fontSizeCurrent.textContent = FONT_SIZE_LABELS[studySettings.fontSize];
  refreshSelectedAudioUrls();
  refreshWordIpa();
  const modeChanged = previousStudyMode && previousStudyMode !== studySettings.studyMode;
  const spellSurfaceChanged = previousSpellMode && previousSpellMode !== studySettings.spellMode;
  if ((modeChanged || spellSurfaceChanged) && studyWords.length && !app.classList.contains('is-finish')) {
    renderCurrentWord();
  }
}

const APPLET_STATUS_CODES = new Map([[1, 'roots'], [2, 'affixes'], [3, 'synonym'], [5, 'phrase']]);
let studyAppletOrder = [...window.ShanbayAppletOrder.DEFAULT_ORDER];
let studyAppletStatus = new Map();
let studyAppletDragKey = null;
let studyAppletStatusLoaded = false;

function appletStatusText() {
  return '';
}

function updateStudyAppletStatusTags() {
  appletOrderList.querySelectorAll('.study-applet-row').forEach((row) => {
    const key = Number(row.dataset.key);
    const tag = row.querySelector('.study-applet-row__status');
    const text = APPLET_STATUS_CODES.has(key) ? appletStatusText(studyAppletStatus.get(key)) : '';
    tag.textContent = text;
    tag.hidden = !text;
  });
}

function renderStudyAppletOrder(nextOrder = studyAppletOrder) {
  studyAppletOrder = window.ShanbayAppletOrder.normalizeOrder(nextOrder);
  const labels = window.ShanbayAppletOrder.LABELS;
  appletOrderList.replaceChildren(...studyAppletOrder.map((key) => {
    const row = document.createElement('li');
    row.className = 'study-applet-row';
    row.dataset.key = String(key);
    const name = document.createElement('span');
    name.className = 'study-applet-row__name';
    name.textContent = labels.get(key);
    const tag = document.createElement('span');
    tag.className = 'study-applet-row__status';
    tag.hidden = true;
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'study-applet-row__handle';
    handle.dataset.dragKey = String(key);
    handle.setAttribute('aria-label', '长按可拖动');
    const image = document.createElement('img');
    image.src = '/apk-resources/res/drawable-xxhdpi/biz_words_icon_applet_cotent_order.webp';
    image.alt = '';
    handle.append(image);
    row.append(name, tag, handle);
    return row;
  }));
  updateStudyAppletStatusTags();
}

function currentStudyAppletOrder() {
  return [...appletOrderList.querySelectorAll('.study-applet-row')].map((row) => Number(row.dataset.key));
}

function moveStudyAppletRow(target, after) {
  if (!studyAppletDragKey || !target || Number(target.dataset.key) === studyAppletDragKey) return;
  const source = appletOrderList.querySelector(`[data-key="${studyAppletDragKey}"]`);
  if (!source) return;
  appletOrderList.insertBefore(source, after ? target.nextSibling : target);
  studyAppletOrder = currentStudyAppletOrder();
  window.ShanbayAppletOrder.save(studyAppletOrder);
  appletOrderList.querySelectorAll('.study-applet-row').forEach((row) => row.classList.remove('is-over'));
  target.classList.add('is-over');
}

function finishStudyAppletDrag() {
  if (studyAppletDragKey === null) return;
  studyAppletOrder = currentStudyAppletOrder();
  appletOrderList.querySelectorAll('.study-applet-row').forEach((row) => row.classList.remove('is-dragging', 'is-over'));
  studyAppletDragKey = null;
}

async function loadStudyAppletStatus() {
  studyAppletStatusLoaded = true;
}

async function openStudyAppletOrderSheet() {
  openStudySettingsPanel(appletOrderSheet);
  studyAppletOrder = await window.ShanbayAppletOrder.ready();
  renderStudyAppletOrder(studyAppletOrder);
  void loadStudyAppletStatus();
}

appletOrderList.addEventListener('pointerdown', (event) => {
  const handle = event.target.closest('.study-applet-row__handle');
  if (!handle) return;
  studyAppletDragKey = Number(handle.dataset.dragKey);
  handle.setPointerCapture(event.pointerId);
  handle.closest('.study-applet-row').classList.add('is-dragging');
  event.preventDefault();
});
appletOrderList.addEventListener('pointermove', (event) => {
  if (studyAppletDragKey === null) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.study-applet-row');
  if (!target) return;
  const bounds = target.getBoundingClientRect();
  moveStudyAppletRow(target, event.clientY > bounds.top + bounds.height / 2);
});
appletOrderList.addEventListener('pointerup', finishStudyAppletDrag);
appletOrderList.addEventListener('pointercancel', finishStudyAppletDrag);
appletOrderReset.addEventListener('click', () => {
  studyAppletOrder = window.ShanbayAppletOrder.reset();
  renderStudyAppletOrder(studyAppletOrder);
});
window.addEventListener('storage', (event) => {
  if (event.key !== window.ShanbayAppletOrder.storageKey()) return;
  studyAppletOrder = window.ShanbayAppletOrder.readOrder();
  renderStudyAppletOrder(studyAppletOrder);
});

const handModeQuestionWindow = document.querySelector('#handModeQuestionWindow');
const handModeHelpButton = document.querySelector('#handModeHelp');

function hideHandModeQuestionWindow() {
  if (handModeQuestionWindow) handModeQuestionWindow.hidden = true;
}

function showHandModeQuestionWindow() {
  if (!(handModeQuestionWindow instanceof HTMLElement) || !(handModeHelpButton instanceof HTMLElement)) return;
  const anchor = handModeHelpButton.getBoundingClientRect();
  const width = 216;
  const height = 54;
  const left = Math.min(window.innerWidth - width, Math.max(0, anchor.left + anchor.width / 2 - width / 2));
  const top = anchor.top + anchor.height + 4;
  handModeQuestionWindow.style.left = `${left}px`;
  handModeQuestionWindow.style.top = `${top}px`;
  handModeQuestionWindow.hidden = false;
}

function closeStudySettings() {
  hideHandModeQuestionWindow();
  app.classList.remove('is-search-quick-settings');
  quickMenu.hidden = true;
  learningSettings.hidden = true;
  fontSizeSheet.hidden = true;
  appletOrderSheet.hidden = true;
  settingsBackdrop.hidden = true;
  studyMoreButton.setAttribute('aria-expanded', 'false');
}

function openStudySettingsPanel(panel) {
  hideHandModeQuestionWindow();
  quickMenu.hidden = true;
  learningSettings.hidden = panel !== learningSettings;
  fontSizeSheet.hidden = panel !== fontSizeSheet;
  appletOrderSheet.hidden = panel !== appletOrderSheet;
  settingsBackdrop.hidden = false;
  studyMoreButton.setAttribute('aria-expanded', 'false');
}

function toggleStudyQuickMenu(fromSearchDetail = false) {
  hideHandModeQuestionWindow();
  const opening = quickMenu.hidden;
  if (fromSearchDetail) app.classList.add('is-search-quick-settings');
  else if (opening) app.classList.remove('is-search-quick-settings');
  learningSettings.hidden = true;
  fontSizeSheet.hidden = true;
  appletOrderSheet.hidden = true;
  quickMenu.hidden = !opening;
  settingsBackdrop.hidden = !opening;
  studyMoreButton.setAttribute('aria-expanded', String(opening));
  if (!opening) app.classList.remove('is-search-quick-settings');
}

studyMoreButton.addEventListener('click', () => toggleStudyQuickMenu(false));
settingsBackdrop.addEventListener('click', closeStudySettings);
document.querySelector('#quickFontSize').addEventListener('click', () => openStudySettingsPanel(fontSizeSheet));
document.querySelector('#quickLearnSettings').addEventListener('click', () => openStudySettingsPanel(learningSettings));
document.querySelector('#quickReportError').addEventListener('click', () => {
  const item = studyWords[currentIndex] || {};
  const example = item.examples?.[0] || {};
  const pastExam = Array.isArray(item.pastExam) ? item.pastExam : [];
  const params = new URLSearchParams({
    word: item.word || document.querySelector('.word')?.textContent?.trim() || '',
    vocabId: item.vocabId || '',
    dictId: item.dictionaryId || 'eeyvu',
    extExample: String(pastExam.length > 0),
    dictSentence: example.contentEn || '',
    dictSentenceCn: example.contentCn || '',
  });
  closeStudySettings();
  controllerOptions.navigateInternal(`/study/word-issue?${params.toString()}`);
});
handModeHelpButton?.addEventListener('click', () => showHandModeQuestionWindow());
document.addEventListener('pointerdown', (event) => {
  if (!(event.target instanceof Node)) return;
  if (handModeQuestionWindow?.hidden) return;
  if (handModeQuestionWindow.contains(event.target) || handModeHelpButton?.contains(event.target)) return;
  hideHandModeQuestionWindow();
});
document.querySelector('#extendedContentOrder').addEventListener('click', () => {
  void openStudyAppletOrderSheet();
});
document.querySelectorAll('.study-radio[data-setting][data-value]').forEach((button) => {
  button.addEventListener('click', () => {
    studySettings[button.dataset.setting] = button.dataset.value;
    saveStudySettings();
    applyStudySettings();
  });
});
document.querySelectorAll('.study-switch[data-setting]').forEach((button) => {
  button.addEventListener('click', () => {
    studySettings[button.dataset.setting] = button.getAttribute('aria-checked') !== 'true';
    saveStudySettings();
    applyStudySettings();
  });
});
fontSizeSlider.addEventListener('input', () => {
  studySettings.fontSize = Number(fontSizeSlider.value);
  saveStudySettings();
  applyStudySettings();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !(quickMenu.hidden && learningSettings.hidden && fontSizeSheet.hidden && appletOrderSheet.hidden)) {
    closeStudySettings();
  }
});
applyStudySettings();

const draftOverlay = document.querySelector('#studyDraft');
const draftCanvas = document.querySelector('#studyDraftCanvas');
const draftContext = draftCanvas.getContext('2d');
const draftGuide = document.querySelector('#draftGuide');
const draftGuideImage = document.querySelector('#draftGuideImage');
const draftShow = document.querySelector('#draftShow');
const draftHandMenu = document.querySelector('#draftHandMenu');
const draftUndo = document.querySelector('#draftUndo');
const draftRedo = document.querySelector('#draftRedo');
const DRAFT_COLORS = ['#ff5939', '#ff7b2b', '#ffea01', '#34c759', '#007aff', '#c04cff', '#333333'];
const DRAFT_GUIDE_STEPS = [
  { id: 'iv_guide1', src: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_guide_step2.png' },
  { id: 'iv_guide2', src: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_guide_step1.png' },
  { id: 'iv_guide3', src: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_guide_step3.png' },
  { id: 'iv_guide_tap', src: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_guide_step5.png' },
  { id: 'iv_guide4', src: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_guide_step4.png' },
];
const DRAFT_TOOL_ICONS = {
  pen: {
    normal: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_normal_type.png',
    selected: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_normal_type_selected.png',
  },
  highlighter: {
    normal: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_highlight_type.png',
    selected: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_highlight_type_selected.png',
  },
  eraser: {
    normal: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_eraser.png',
    selected: '/apk-resources/res/drawable-xxhdpi/biz_wg_icon_draw_eraser_selected.png',
  },
};
const DRAFT_GUIDE_SEEN_KEY = 'shanbei.draft.guide.seen.v1';
const DRAFT_DOCUMENT_STORAGE_PREFIX = 'shanbei.draft.native.v2:';
const DRAFT_CLOUD_CLEARED_KEY = 'shanbei.draft.cloud.cleared.v1';
const DRAFT_CLOUD_HASHES_KEY = 'shanbei.draft.cloud.hashes.v1';
const DRAFT_CLOUD_PENDING_KEY = 'shanbei.draft.cloud.pending.v1';
const DraftDocument = window.DraftDocumentNative;
let draftState = { tool: 'pen', color: '#333333', size: 'middle', strokes: [], undo: [], redo: [] };
let draftDrawing = false;
let draftPointerId = null;
let draftCurrentStroke = null;
let draftGuideStep = 0;
let draftOrientation = window.matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait';
let draftHandMode = 'both';
let draftDocumentId = '';
let draftDocument = DraftDocument.emptyDocument();
let draftCloudTimer = 0;
let draftCloudSyncing = false;
let draftCloudSyncQueued = false;

function currentDraftWord() {
  return studyWords[currentIndex]?.word || document.querySelector('.detail-word-row h1')?.textContent?.trim() || 'unknown';
}

function currentDraftItem() {
  return studyWords[currentIndex] || null;
}

function currentDraftId() {
  const item = currentDraftItem();
  if (notePreferenceUserId && item?.dictionaryId && item?.vocabId) {
    return `${notePreferenceUserId}_${item.dictionaryId}_${item.vocabId}`;
  }
  return `local_${currentDraftWord()}`;
}


function readDraftMap(storageKey) {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function writeDraftMap(storageKey, value) {
  try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch {}
}

function draftCloudWasCleared(id) {
  return readDraftMap(DRAFT_CLOUD_CLEARED_KEY)[id] === true;
}

function markDraftCloudCleared(id) {
  const cleared = readDraftMap(DRAFT_CLOUD_CLEARED_KEY);
  cleared[id] = true;
  writeDraftMap(DRAFT_CLOUD_CLEARED_KEY, cleared);
  const pending = readDraftMap(DRAFT_CLOUD_PENDING_KEY);
  delete pending[id];
  writeDraftMap(DRAFT_CLOUD_PENDING_KEY, pending);
}

function unmarkDraftCloudCleared(id) {
  const cleared = readDraftMap(DRAFT_CLOUD_CLEARED_KEY);
  if (!cleared[id]) return;
  delete cleared[id];
  writeDraftMap(DRAFT_CLOUD_CLEARED_KEY, cleared);
}

function markDraftCloudPending(id) {
  const pending = readDraftMap(DRAFT_CLOUD_PENDING_KEY);
  pending[id] = true;
  writeDraftMap(DRAFT_CLOUD_PENDING_KEY, pending);
}

function clearDraftCloudPending(id, hash) {
  const pending = readDraftMap(DRAFT_CLOUD_PENDING_KEY);
  delete pending[id];
  writeDraftMap(DRAFT_CLOUD_PENDING_KEY, pending);
  const hashes = readDraftMap(DRAFT_CLOUD_HASHES_KEY);
  hashes[id] = hash;
  writeDraftMap(DRAFT_CLOUD_HASHES_KEY, hashes);
}

function cloneDraftStrokes(strokes) {
  return strokes.map((stroke) => ({ ...stroke, points: stroke.points.map((point) => ({ ...point })) }));
}
function loadDraftDocument(id) {
  try {
    const stored = localStorage.getItem(`${DRAFT_DOCUMENT_STORAGE_PREFIX}${id}`);
    return stored ? DraftDocument.parse(stored) : DraftDocument.emptyDocument();
  } catch {
    return DraftDocument.emptyDocument();
  }
}

function saveDraftDocument(id, document) {
  try { localStorage.setItem(`${DRAFT_DOCUMENT_STORAGE_PREFIX}${id}`, DraftDocument.serialize(document)); } catch {}
}

function loadDraftStrokes() {
  return DraftDocument.layerToStrokes(
    draftDocument[draftOrientation],
    draftCanvas.clientWidth,
    draftCanvas.clientHeight,
  );
}

function saveDraftStrokes() {
  const id = draftDocumentId || currentDraftId();
  draftDocumentId = id;
  const canvasWidth = draftCanvas.clientWidth || 1;
  const canvasHeight = draftCanvas.clientHeight || 1;
  const layer = DraftDocument.layerFromStrokes(draftState.strokes, canvasWidth, canvasHeight);
  draftDocument[draftOrientation] = layer.paths.length ? layer : null;
  saveDraftDocument(id, draftDocument);
  if (DraftDocument.isEmpty(draftDocument)) {
    markDraftCloudCleared(id);
  } else {
    unmarkDraftCloudCleared(id);
    markDraftCloudPending(id);
    scheduleDraftCloudSync();
  }
}

async function fetchCloudDraftDocument(id) {
  if (!notePreferenceUserId || !id || draftCloudWasCleared(id)) return null;
  try {
    const response = await fetch(`/shanbay-api/wordslearning/user_vocab_handwritten_notes?key=${encodeURIComponent(id)}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const note = await response.json();
    if (note?.meta?.platform !== 'android' || !note.meta.document) return null;
    const document = DraftDocument.parse(note.meta.document);
    if (DraftDocument.isEmpty(document)) return null;
    saveDraftDocument(id, document);
    return document;
  } catch {
    return null;
  }
}

function blobBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(reader.error || new Error('draft image encode failed'));
    reader.readAsDataURL(blob);
  });
}

async function syncDraftCloud() {
  if (draftCloudSyncing) {
    draftCloudSyncQueued = true;
    return;
  }
  const id = draftDocumentId;
  if (!notePreferenceUserId || !id || DraftDocument.isEmpty(draftDocument)) return;
  const serialized = DraftDocument.serialize(draftDocument);
  if (readDraftMap(DRAFT_CLOUD_HASHES_KEY)[id] === serialized) {
    clearDraftCloudPending(id, serialized);
    return;
  }
  draftCloudSyncing = true;
  try {
    const png = await DraftDocument.renderPng(draftDocument);
    const response = await fetch('/draft-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ key: id, document: serialized, imageBase64: await blobBase64(png) }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    clearDraftCloudPending(id, serialized);
  } catch (error) {
    console.warn('draft cloud sync failed', error.message);
  } finally {
    draftCloudSyncing = false;
    if (draftCloudSyncQueued) {
      draftCloudSyncQueued = false;
      scheduleDraftCloudSync(250);
    }
  }
}

function scheduleDraftCloudSync(delay = 1200) {
  clearTimeout(draftCloudTimer);
  draftCloudTimer = setTimeout(() => { void syncDraftCloud(); }, delay);
}

function resizeDraftCanvas() {
  if (draftOverlay.hidden) return;
  const rect = draftOverlay.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  draftCanvas.width = Math.max(1, Math.round(rect.width * ratio));
  draftCanvas.height = Math.max(1, Math.round(rect.height * ratio));
  draftContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  redrawDraft();
}

function drawDraftStroke(stroke) {
  const layer = DraftDocument.layerFromStrokes([stroke], draftCanvas.clientWidth, draftCanvas.clientHeight);
  const path = layer.paths[0];
  if (path) DraftDocument.drawPath(draftContext, path, 1);
}

function redrawDraft() {
  draftContext.clearRect(0, 0, draftCanvas.clientWidth, draftCanvas.clientHeight);
  const layer = DraftDocument.layerFromStrokes(draftState.strokes, draftCanvas.clientWidth, draftCanvas.clientHeight);
  layer.paths.forEach((path) => DraftDocument.drawPath(draftContext, path, 1));
  draftUndo.disabled = draftState.undo.length === 0;
  draftRedo.disabled = draftState.redo.length === 0;
}

function setDraftTool(tool) {
  draftState.tool = tool;
  document.querySelectorAll('[data-draft-tool]').forEach((button) => {
    const selected = button.dataset.draftTool === tool;
    button.classList.toggle('is-selected', selected);
    const image = button.querySelector('img');
    if (image && DRAFT_TOOL_ICONS[tool]) image.src = DRAFT_TOOL_ICONS[tool][selected ? 'selected' : 'normal'];
  });
}

function setDraftSize(size) {
  draftState.size = size;
  document.querySelectorAll('[data-draft-size]').forEach((button) => {
    button.classList.toggle('is-selected', button.dataset.draftSize === size);
  });
}

function setDraftHandMode(mode) {
  draftHandMode = mode === 'pen' ? 'pen' : 'both';
  draftOverlay.dataset.handMode = draftHandMode;
  document.querySelectorAll('[data-draft-hand-mode]').forEach((button) => {
    button.classList.toggle('is-selected', button.dataset.draftHandMode === draftHandMode);
    button.setAttribute('aria-pressed', String(button.dataset.draftHandMode === draftHandMode));
  });
}
function setDraftColor(color) {
  draftState.color = color;
  document.querySelectorAll('[data-draft-color]').forEach((button) => {
    button.classList.toggle('is-selected', button.dataset.draftColor === color);
  });
}

function showDraftGuideStep() {
  const step = DRAFT_GUIDE_STEPS[draftGuideStep];
  if (!step) {
    draftGuide.hidden = true;
    try { localStorage.setItem(DRAFT_GUIDE_SEEN_KEY, '1'); } catch {}
    return;
  }
  draftGuide.dataset.step = String(draftGuideStep + 1);
  draftGuideImage.dataset.androidId = `com.shanbay.sentence:id/${step.id}`;
  draftGuideImage.src = step.src;
  draftGuide.hidden = false;
}

async function openDraft() {
  setDraftHandMode(draftHandMode);
  draftHandMenu.hidden = true;
  draftOrientation = window.matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait';
  draftDocumentId = currentDraftId();
  draftOverlay.hidden = false;
  draftShow.hidden = true;
  draftOverlay.classList.remove('is-bar-hidden');
  requestAnimationFrame(resizeDraftCanvas);

  try { await notePreferenceReady; } catch {}
  draftDocument = loadDraftDocument(draftDocumentId);
  if (DraftDocument.isEmpty(draftDocument) && !draftDocumentId.startsWith('local_')) {
    const cloudDocument = await fetchCloudDraftDocument(draftDocumentId);
    if (cloudDocument) draftDocument = cloudDocument;
  }
  draftState.strokes = loadDraftStrokes();
  draftState.undo = [];
  draftState.redo = [];
  setDraftTool('pen');
  setDraftSize('middle');
  setDraftColor('#333333');
  requestAnimationFrame(() => {
    resizeDraftCanvas();
    let seen = false;
    try { seen = localStorage.getItem(DRAFT_GUIDE_SEEN_KEY) === '1'; } catch {}
    if (seen) draftGuide.hidden = true;
    else {
      draftGuideStep = 0;
      showDraftGuideStep();
    }
  });
}

function closeDraft() {
  if (draftOverlay.hidden) return;
  saveDraftStrokes();
  void syncDraftCloud();
  draftOverlay.hidden = true;
  draftGuide.hidden = true;
  draftShow.hidden = true;
}

function draftPoint(event) {
  const rect = draftCanvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
  };
}

draftCanvas.addEventListener('pointerdown', (event) => {
  if (draftHandMode === 'pen' && event.pointerType !== 'pen') return;
  if (draftOverlay.hidden || !draftGuide.hidden) return;
  draftDrawing = true;
  draftPointerId = event.pointerId;
  draftCanvas.setPointerCapture(event.pointerId);
  draftState.undo.push(cloneDraftStrokes(draftState.strokes));
  draftState.redo = [];
  draftCurrentStroke = {
    id: DraftDocument.newPathId(),
    createdAt: Date.now(),
    tool: draftState.tool,
    color: draftState.color,
    size: draftState.size,
    width: DraftDocument.widthForStroke({ tool: draftState.tool, size: draftState.size }),
    points: [draftPoint(event)],
  };
  draftState.strokes.push(draftCurrentStroke);
  drawDraftStroke(draftCurrentStroke);
  draftUndo.disabled = false;
  draftRedo.disabled = true;
});

draftCanvas.addEventListener('pointermove', (event) => {
  if (!draftDrawing || event.pointerId !== draftPointerId || !draftCurrentStroke) return;
  const point = draftPoint(event);
  const previous = draftCurrentStroke.points[draftCurrentStroke.points.length - 1];
  if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 0.0015) return;
  draftCurrentStroke.points.push(point);
  drawDraftStroke({ ...draftCurrentStroke, points: [previous, point] });
});

function endDraftStroke(event) {
  if (!draftDrawing || (event && event.pointerId !== draftPointerId)) return;
  draftDrawing = false;
  draftCurrentStroke = null;
  draftPointerId = null;
  saveDraftStrokes();
}

draftCanvas.addEventListener('pointerup', endDraftStroke);
draftCanvas.addEventListener('pointercancel', endDraftStroke);
draftCanvas.addEventListener('pointerleave', (event) => {
  if (event.buttons === 0) endDraftStroke(event);
});

document.querySelectorAll('[data-draft-tool]').forEach((button) => {
  button.addEventListener('click', () => setDraftTool(button.dataset.draftTool));
});
document.querySelectorAll('[data-draft-size]').forEach((button) => {
  button.addEventListener('click', () => setDraftSize(button.dataset.draftSize));
});
DRAFT_COLORS.forEach((color) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.draftColor = color;
  button.style.background = color;
  button.setAttribute('aria-label', color);
  button.addEventListener('click', () => setDraftColor(color));
  document.querySelector('#draftColors').append(button);
});
setDraftColor('#333333');

document.querySelector('#draftOpen').addEventListener('click', () => { void openDraft(); });
document.querySelector('#draftClose').addEventListener('click', closeDraft);
document.querySelector('#draftClear').addEventListener('click', () => {
  if (!draftState.strokes.length) return;
  draftState.undo.push(cloneDraftStrokes(draftState.strokes));
  draftState.redo = [];
  draftState.strokes = [];
  saveDraftStrokes();
  redrawDraft();
});
draftUndo.addEventListener('click', () => {
  if (!draftState.undo.length) return;
  draftState.redo.push(cloneDraftStrokes(draftState.strokes));
  draftState.strokes = draftState.undo.pop();
  saveDraftStrokes();
  redrawDraft();
});
draftRedo.addEventListener('click', () => {
  if (!draftState.redo.length) return;
  draftState.undo.push(cloneDraftStrokes(draftState.strokes));
  draftState.strokes = draftState.redo.pop();
  saveDraftStrokes();
  redrawDraft();
});
document.querySelector('#draftHide').addEventListener('click', () => {
  draftOverlay.classList.add('is-bar-hidden');
  draftShow.hidden = false;
});
draftShow.addEventListener('click', () => {
  draftOverlay.classList.remove('is-bar-hidden');
  draftShow.hidden = true;
});
document.querySelector('#draftHandSetting').addEventListener('click', (event) => {
  event.stopPropagation();
  draftHandMenu.hidden = !draftHandMenu.hidden;
  document.querySelector('#draftHandSetting').classList.toggle('is-selected', !draftHandMenu.hidden);
});
draftHandMenu.addEventListener('click', (event) => event.stopPropagation());
document.querySelectorAll('[data-draft-hand-mode]').forEach((button) => {
  button.addEventListener('click', () => setDraftHandMode(button.dataset.draftHandMode));
});
document.querySelector('#draftStorageExplain').addEventListener('click', () => {
  void 0;
});
document.addEventListener('click', () => {
  if (draftHandMenu.hidden) return;
  draftHandMenu.hidden = true;
  document.querySelector('#draftHandSetting').classList.remove('is-selected');
});
draftGuide.addEventListener('click', () => {
  draftGuideStep += 1;
  showDraftGuideStep();
});

window.addEventListener('resize', () => {
  if (draftOverlay.hidden) return;
  const nextOrientation = window.matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait';
  if (nextOrientation !== draftOrientation) {
    saveDraftStrokes();
    draftOrientation = nextOrientation;
    draftState.strokes = loadDraftStrokes();
    draftState.undo = [];
    draftState.redo = [];
  }
  resizeDraftCanvas();
});

window.addEventListener('pagehide', () => {
  if (draftOverlay.hidden) return;
  saveDraftStrokes();
  void syncDraftCloud();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || draftOverlay.hidden) return;
  saveDraftStrokes();
  void syncDraftCloud();
});

const studySearch = document.querySelector('#studySearch');
const studySearchDetail = document.querySelector('#studySearchDetail');
const studySearchInput = document.querySelector('#studySearchInput');
const studySearchClear = document.querySelector('#studySearchClear');
const studySearchResults = document.querySelector('#studySearchResults');
const studySearchResultList = document.querySelector('#studySearchResultList');
const studySearchEmpty = document.querySelector('#studySearchEmpty');
const studySearchHistory = document.querySelector('#studySearchHistory');
const studySearchHistoryList = document.querySelector('#studySearchHistoryList');
const STUDY_SEARCH_HISTORY_KEY = 'shanbei.study.search.history.v1';
const SEARCH_LABEL_NAMES = ['\u8003\u7814', '\u56db\u7ea7', '\u516d\u7ea7', '\u4e13\u5347\u672c', '\u9ad8\u8003', '\u96c5\u601d'];
let studySearchMode = 'general';
let studySearchSeq = 0;
let studySearchTimer = 0;
let studySearchCurrentItem = null;
let studySearchWordAudioUrl = '';
let studySearchDetailSeq = 0;
const studySearchCollectionStates = new Map();
let studySearchCollectionBusy = false;
let studySearchCollectionToken = 0;
let quickQuestionsPayload = null;
let activeAiContext = null;
const STUDY_BOOK_INDEX_CACHE_PREFIX = 'shanbei.study.book-index.v1.';
let studyBookIndexPromise = null;
let pendingStudySelectedText = '';

function readStudySearchHistory() {
  try {
    const values = JSON.parse(localStorage.getItem(STUDY_SEARCH_HISTORY_KEY) || '[]');
    return Array.isArray(values) ? values.filter((value) => typeof value === 'string').slice(0, 12) : [];
  } catch {
    return [];
  }
}

function writeStudySearchHistory(values) {
  try { localStorage.setItem(STUDY_SEARCH_HISTORY_KEY, JSON.stringify(values.slice(0, 12))); } catch {}
}

function addStudySearchHistory(word) {
  const normalized = String(word || '').trim();
  if (!normalized) return;
  const values = readStudySearchHistory().filter((value) => value.toLowerCase() !== normalized.toLowerCase());
  values.unshift(normalized);
  writeStudySearchHistory(values);
  renderStudySearchHistory();
}

function renderStudySearchHistory() {
  if (studySearchInput.value.trim() || studySearchMode !== 'general') {
    studySearchHistory.hidden = true;
    return;
  }
  const values = readStudySearchHistory();
  studySearchHistory.hidden = values.length === 0;
  studySearchHistoryList.replaceChildren(...values.map((value) => {
    const button = element('button', '', value);
    button.type = 'button';
    button.addEventListener('click', () => {
      studySearchInput.value = value;
      studySearchClear.hidden = false;
      runStudySearch(value);
    });
    return button;
  }));
}

function setStudySearchMode(mode) {
  studySearchMode = mode;
  studySearch.classList.toggle('is-book-mode', mode === 'book');
  document.querySelector('#studySearchGeneral').classList.toggle('is-selected', mode === 'general');
  document.querySelector('#studySearchBook').classList.toggle('is-selected', mode === 'book');
  runStudySearch(studySearchInput.value);
}

function renderStudySearchRows(items) {
  const seen = new Set();
  const rows = items.filter((item) => {
    const key = item.vocabularyId || `${item.word}|${item.pos}|${item.definitionCn}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  studySearchResultList.replaceChildren(...rows.map((item) => {
    const button = element('button', 'study-search-result');
    button.type = 'button';
    const word = androidElement('span', 'item_auto_complete_word', 'study-search-result__word', item.word || '');
    const body = element('span', 'study-search-result__body');
    body.append(
      androidElement('span', 'tv_part', 'study-search-result__pos', item.pos || ''),
      androidElement('span', 'item_auto_complete_define', 'study-search-result__definition', item.definitionCn || ''),
    );
    button.append(word, body);
    button.addEventListener('click', () => openStudySearchDetail(item));
    return button;
  }));
  studySearchResults.hidden = rows.length === 0;
  studySearchEmpty.hidden = rows.length !== 0;
  studySearchHistory.hidden = true;
}

function decodeStudyPayload(payload) {
  if (payload?.data && window.ShanbayDecode) {
    const decoded = window.ShanbayDecode.decodeJSON(payload.data);
    if (decoded) return decoded;
  }
  return payload;
}

async function loadStudyBookIndex() {
  if (studyBookIndexPromise) return studyBookIndexPromise;
  studyBookIndexPromise = (async () => {
    const current = await apiJSON('wordsapp/user_material_books/current', {}, 15000);
    const book = current?.materialbook || {};
    const bookId = current?.materialbook_id || book.id;
    if (!bookId) throw new Error('\u5f53\u524d\u8bcd\u4e66\u7f3a\u5c11 id');
    const total = Number(book.total_count || current?.total_count || 0);
    const version = String(current?.updated_at || book.updated_at || total);
    const cacheKey = `${STUDY_BOOK_INDEX_CACHE_PREFIX}${bookId}.${version}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (Array.isArray(cached?.words) && Number(cached.total) === total) return cached;
    } catch {}
    const size = 50;
    const path = (page) => `wordsapp/material_books/${encodeURIComponent(bookId)}/item_list?page=${page}&ipp=${size}`;
    const first = decodeStudyPayload(await apiJSON(path(1), {}, 20000));
    const indexTotal = Number(first?.total || total);
    const pageCount = Math.ceil(indexTotal / size);
    const rows = [...(first?.objects || [])];
    let page = 2;
    while (page <= pageCount) {
      const batch = [];
      for (let next = page; next < page + 4 && next <= pageCount; next += 1) batch.push(next);
      const payloads = await Promise.all(batch.map((next) => apiJSON(path(next), {}, 20000)));
      payloads.forEach((payload) => rows.push(...(decodeStudyPayload(payload)?.objects || [])));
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
    studyBookIndexPromise = null;
    throw error;
  });
  return studyBookIndexPromise;
}

async function runStudySearch(rawQuery) {
  const query = String(rawQuery || '').trim();
  const seq = ++studySearchSeq;
  studySearchClear.hidden = !query;
  if (!query) {
    studySearchResults.hidden = true;
    studySearchEmpty.hidden = true;
    studySearchResultList.replaceChildren();
    renderStudySearchHistory();
    return;
  }
  studySearchHistory.hidden = true;
  if (studySearchMode === 'book') {
    studySearchEmpty.hidden = true;
    try {
      const index = await loadStudyBookIndex();
      if (seq !== studySearchSeq) return;
      const needle = query.toLowerCase();
      const rows = index.words
        .map((item) => ({
          ...item,
          score: item.word.toLowerCase() === needle ? 0
            : item.word.toLowerCase().startsWith(needle) ? 1
              : item.word.toLowerCase().includes(needle) ? 2
                : String(item.definitionCn || '').includes(query) ? 3 : 99,
        }))
        .filter((item) => item.score < 99)
        .sort((a, b) => a.score - b.score || a.word.localeCompare(b.word))
        .slice(0, 50)
        .map(({ score, ...item }) => item);
      renderStudySearchRows(rows);
      ShanbayApi.markSource('api', { scope: 'study-book-search', cache: 'live-book-index' });
    } catch (error) {
      if (seq !== studySearchSeq) return;
      studySearchResultList.replaceChildren();
      studySearchResults.hidden = true;
      studySearchEmpty.hidden = false;
      ShanbayApi.markSource('unavailable', { scope: 'study-book-search', reason: error.message });
    }
    return;
  }
  try {
    const response = await fetch(`/local-search?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (seq !== studySearchSeq) return;
    renderStudySearchRows(data.results || []);
    ShanbayApi.markSource('offline-index', { scope: 'study-search' });
  } catch (error) {
    if (seq !== studySearchSeq) return;
    studySearchResultList.replaceChildren();
    studySearchResults.hidden = true;
    studySearchEmpty.hidden = false;
    ShanbayApi.markSource('unavailable', { scope: 'study-search', reason: error.message });
  }
}

function openStudySearch() {
  closeStudySettings();
  closeDraft();
  const selectedText = String(pendingStudySelectedText || window.getSelection()?.toString() || '').trim().slice(0, 140);
  pendingStudySelectedText = '';
  studySearch.hidden = false;
  studySearchDetail.hidden = true;
  studySearchInput.value = selectedText;
  studySearchClear.hidden = !selectedText;
  studySearchResults.hidden = true;
  studySearchEmpty.hidden = true;
  if (selectedText) runStudySearch(selectedText);
  else renderStudySearchHistory();
  requestAnimationFrame(() => studySearchInput.focus());
}

function closeStudySearch() {
  studySearch.hidden = true;
  studySearchDetail.hidden = true;
  studySearchCurrentItem = null;
  studySearchWordAudioUrl = '';
}

function localSearchSenses(item) {
  return (item?.senses || []).map((sense, index) => ({
    id: sense.id || sense.sense_id || `local-${index}`,
    pos: sense.pos || '',
    definition_cn: sense.definition_cn || sense.definitionCn || '',
    definition_en: sense.definition_en || sense.definitionEn || '',
    sense_id: sense.sense_id || sense.id || '',
  }));
}

function createSearchSenseRow(sense, examples) {
  const row = element('article', 'study-search-sense');
  row.append(
    androidElement('span', 'tv_part', 'study-search-sense__pos', sense.pos || ''),
    androidElement('p', 'item_define', 'study-search-sense__definition', stripVocabMarkup(sense.definition_cn || sense.definition_en || '')),
  );
  const matching = examples.filter((example) => !sense.sense_id || example.sense_id === sense.sense_id || example.sense_id === sense.id);
  const example = matching[0] || null;
  if (example) {
    const box = element('div', 'study-search-example');
    box.dataset.androidId = 'com.shanbay.sentence:id/layout_example';
    const title = androidElement('span', 'iv_example_title', 'study-search-example__source', '\u4f8b\u53e5');
    const en = androidElement('p', 'tv_example_en', 'study-search-example__en');
  en.innerHTML = renderVocabMarkup(example.content_en || example.contentEn || '');
    const cn = androidElement('p', 'tv_example_cn', 'study-search-example__cn', example.content_cn || example.contentCn || '');
    box.append(title, en, cn);
    if (example.source_name || example.source) {
      box.append(element('span', 'study-search-example__source', example.source_name || example.source || ''));
    }
    const audioUrl = example.audios?.us?.url || example.audios?.uk?.url || example.audio_us || example.audio_uk || '';
    if (audioUrl) {
      const audio = androidElement('button', 'iv_audio', 'study-search-example__audio');
      audio.append(assetImage('/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp'));
      audio.type = 'button';
      audio.setAttribute('aria-label', '\u4f8b\u53e5\u53d1\u97f3');
      audio.addEventListener('click', () => playUrl(audioUrl, '\u4f8b\u53e5'));
      box.append(audio);
    }
    row.append(box);
  }
  return row;
}

function renderStudySearchShanbay(senses, examples = []) {
  const container = document.querySelector('#studySearchShanbayDetail');
  container.replaceChildren();
  if (!senses.length) {
    container.append(element('p', 'study-search-example__cn', '\u6682\u65e0\u91ca\u4e49'));
    return;
  }
  senses.forEach((sense) => container.append(createSearchSenseRow(sense, examples)));
}

function renderStudySearchLabels(labels) {
  const container = document.querySelector('#studySearchLabels');
  container.replaceChildren(...(labels || []).map((value) => {
    const index = Number(value) - 1;
    return element('span', '', SEARCH_LABEL_NAMES[index] || '');
  }).filter((node) => node.textContent));
}

function renderStudySearchCollins(senses, examples) {
  const container = document.querySelector('#studySearchCollinsDetail');
  const tab = document.querySelector('#studySearchCollinsTab');
  container.replaceChildren();
  tab.hidden = collinsAccessEnabled === false;
  if (collinsAccessEnabled === false) return false;
  const row = Array.isArray(senses) ? senses[0] : senses;
  if (!row) {
    container.append(element('p', 'study-search-example__cn', '暂无柯林斯释义'));
    tab.hidden = true;
    return false;
  }
  const definitions = row.definitions?.en_v2 || row.definitions?.en || [];
  const chinese = row.definitions?.cn || [];
  const exampleRows = Array.isArray(examples) ? examples : [];
  const cnEnabled = collinsChineseEnabled();
  definitions.forEach((definition, index) => {
    const senseId = definition.sense_id || '';
    const cn = chinese.find((item) => item.sense_id === senseId) || chinese[index] || {};
    const example = exampleRows.find((item) => item.sense_id === senseId) || exampleRows[index];
    container.append(createSearchSenseRow({
      id: senseId || `collins-${index}`,
      sense_id: senseId,
      pos: definition.pos || cn.pos || '',
      definition_en: stripVocabMarkup(definition.def || ''),
      definition_cn: cnEnabled ? (cn.def || '') : '',
    }, example ? [{
      ...example,
      content_en: example.content_en_v2 || example.content_en || '',
      content_cn: cnEnabled ? (example.content_cn || '') : '',
      audios: example.audio || {},
    }] : []));
  });
  tab.hidden = definitions.length === 0;
  return definitions.length > 0;
}

function setStudySearchDictionary(mode, persist = false) {
  const collinsTabControl = document.querySelector('#studySearchCollinsTab');
  const collins = mode === 'collins' && !collinsTabControl.hidden;
  studySearchDetail.dataset.dictionary = collins ? 'collins' : 'shanbay';
  document.querySelector('#studySearchShanbayTab').classList.toggle('is-selected', !collins);
  collinsTabControl.classList.toggle('is-selected', collins);
  document.querySelector('#studySearchShanbayDetail').hidden = collins;
  document.querySelector('#studySearchCollinsDetail').hidden = !collins;
  if (persist) saveDetailDictionaryPreference(collins ? 'collins' : 'shanbay');
}

function renderStudySearchAiQuestions(questions) {
  const container = document.querySelector('#studySearchAiSuggestions');
  container.replaceChildren(...questions.slice(0, 4).map((question) => {
    const button = androidElement('button', 'v_hot_area', 'study-search-ai-question');
    button.type = 'button';
    button.append(androidElement('span', 'tv_answer', '', question.content || ''));
    button.addEventListener('click', () => loadStudySearchAiAnswer(question.id, button));
    return button;
  }));
}

function appendNoteExamineBadge(entry, note) {
  if (Number(note.tagKey || 0) !== 2) return;
  const examine = element('div', 'note-examine');
  const icon = element('img');
  icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_examine.webp';
  icon.alt = '';
  examine.append(icon, element('span', '', '\u5ba1\u6838\u4e2d'));
  entry.append(examine);
}

function renderStudySearchNotes(payload) {
  const card = document.querySelector('#studySearchNotesCard');
  const list = document.querySelector('#studySearchNotes');
  const notes = orderedNotesForPreference(mapNotes(payload));
  list.replaceChildren(...notes.map((note) => {
    const entry = element('article', 'note-entry');
    const row = element('div', 'note-row');
    const content = androidElement('p', 'tv_note_content', '', stripVocabMarkup(note.content || ''));
    const star = androidElement('button', 'iv_note_star');
    star.type = 'button';
    updateNoteStar(star, note);
    star.addEventListener('click', () => toggleNoteFavorite(note, star));
    row.append(content, star);
    entry.append(row);
    if (note.mediaUrls?.length) {
      const media = element('div', 'note-media');
      note.mediaUrls.forEach((url) => {
        const image = element('img');
        image.src = url;
        image.alt = '';
        media.append(image);
      });
      entry.append(media);
    }
    if (note.officialLabel) {
      const official = element('div', 'official-row');
      official.append(
        androidElement('span', 'tv_official', '', '\u6247\u8d1d\u5b98\u65b9'),
        androidElement('span', 'tv_official_type', '', note.officialLabel),
      );
      entry.append(official);
    }
    if (note.author) entry.append(androidElement('p', 'tv_note_author', 'note-author', `\u4f5c\u8005\uff1a${note.author}`));
    appendNoteExamineBadge(entry, note);
    return entry;
  }));
  card.hidden = notes.length === 0;
}

async function loadStudySearchAiAnswer(questionId, button) {
  if (!questionId || button.dataset.busy === 'true') return;
  button.dataset.busy = 'true';
  const answer = await apiJSON(`learningcopilot/vocab_copilot/pre_vocab_question_answer/${encodeURIComponent(questionId)}?position=2`).catch(() => null);
  button.dataset.busy = 'false';
  if (!answer) {
    button.dataset.loadState = 'failed';
    return;
  }
  const answerBox = element('p', 'study-search-ai-answer', stripVocabMarkup(answer.answer?.content || answer.answer?.markdown_content || ''));
  button.closest('#studySearchAiCard').append(answerBox);
}

async function loadStudySearchDetail(item) {
  const seq = ++studySearchDetailSeq;
  const id = encodeURIComponent(item.vocabularyId || '');
  const dictId = studyWords[currentIndex]?.dictionaryId || 'eeyvu';
  if (!id) return;
  try {
    const [vocab, senses, examples, synonyms, roots, affixes, phrase, reco, notes] = await Promise.all([
      apiJSON(`abc/words/vocabularies?vocabulary_ids=${id}&aggs=syllable`).catch(() => null),
      apiJSON(`wordsapp/vocab/vocab_senses?dict_id=${encodeURIComponent(dictId)}&vocab_ids=${id}&use_cdn=redirect`).catch(() => null),
      apiJSON(`wordsapp/vocab/ext_examples?dict_id=${encodeURIComponent(dictId)}&with_ext_example_count_desc=true&with_highlights=true&vocab_ids=${id}`).catch(() => null),
      apiJSON(`abc/applets/synonym_words?vocabulary_ids=${id}`).catch(() => null),
      apiJSON(`abc/applets/single_roots?vocabulary_ids=${id}`).catch(() => null),
      apiJSON(`abc/applets/affixes?vocabulary_ids=${id}`).catch(() => null),
      apiJSON(`apollo/phrase/user_phrase_words/vocab_ids?allow_limited_access=true&vocab_ids=${id}`).catch(() => null),
      apiJSON(`learningcopilot/vocab_copilot/${id}/reco_pre_vocab_questions/?fail_count=0.0&vocab_type=2&position=2`).catch(() => null),
      apiJSON(`wordsapp/user_vocab_notes/vocab_detail/agg?vocab_id=${id}`).catch(() => null),
    ]);
    if (seq !== studySearchDetailSeq || studySearchDetail.hidden) return;
    const word = vocab?.objects?.[0] || {};
    const senseObject = senses?.objects?.[0] || {};
    const senseRows = senseObject.senses || localSearchSenses(item);
    const exampleRows = examples?.objects?.[0]?.examples || [];
    document.querySelector('#studySearchWord').textContent = word.word || item.word || '';
    document.querySelector('#studySearchIpa').textContent = formatIpa(word.sound?.ipa_us || word.sound?.ipa_uk || '');
    studySearchWordAudioUrl = word.sound?.audio_us_urls?.[0] || word.sound?.audio_uk_urls?.[0] || '';
    renderStudySearchLabels(senseObject.labels || []);
    renderStudySearchShanbay(senseRows, exampleRows);
    const synonymsRow = (synonyms?.value || synonyms || [])[0] || {};
    const synonymWords = (synonymsRow.synonym_words || []).map((entry) => entry.word).filter(Boolean);
    const synonymCard = document.querySelector('#studySearchSynonymCard');
    synonymCard.hidden = synonymWords.length === 0;
    document.querySelector('#studySearchSynonyms').textContent = synonymWords.join(' | ');
    const rootRow = (roots?.value || roots || [])[0] || {};
    const rootWords = rootRow.single_roots || rootRow.singleRoots || [];
    const rootsCard = document.querySelector('#studySearchRootsCard');
    rootsCard.hidden = rootWords.length === 0 && !rootRow.defn;
    document.querySelector('#studySearchRoots').textContent = rootRow.defn || rootWords.map((entry) => entry.content || entry.defn || '').filter(Boolean).join('\n');
    const affixRow = (affixes?.value || affixes || [])[0] || {};
    const derived = (affixRow.word_tree || []).filter((entry) => entry.word && entry.word !== (word.word || item.word));
    const derivedCard = document.querySelector('#studySearchDerivedCard');
    derivedCard.hidden = derived.length === 0;
    document.querySelector('#studySearchDerived').replaceChildren(...derived.map((entry) => {
      const row = element('div');
      const definition = entry.definitions?.[0] || {};
      row.textContent = `${entry.word} ${definition.pos || ''} ${definition.definition_cn || ''}`;
      return row;
    }));
    const phraseRows = phrase?.objects?.[0]?.phrases || [];
    const phraseCard = document.querySelector('#studySearchPhraseCard');
    phraseCard.hidden = phraseRows.length === 0;
    document.querySelector('#studySearchPhrases').replaceChildren(...phraseRows.slice(0, 6).map((entry) => {
      const row = element('div', 'study-search-phrase-row');
      row.append(
        androidElement('strong', 'tv_phrase', '', entry.content || ''),
        androidElement('span', 'tv_phrase_translation', '', entry.senses?.[0]?.definition_cn || ''),
      );
      if (entry.tags?.length) row.append(androidElement('em', 'tv_phrase_tag', '', entry.tags[0]));
      return row;
    }));
    renderStudySearchNotes(notes);
    renderStudySearchAiQuestions(reco?.reco_questions || []);
    ShanbayApi.markSource('api', { scope: 'study-search-detail' });
  } catch (error) {
    ShanbayApi.markSource('unavailable', { scope: 'study-search-detail', reason: error.message });
  }
  try {
    const [collinsSenses, collinsExamples] = await Promise.all([
      apiCdn(`abc/applets/collins/batch/vocabulary_senses?ids=${id}&use_cdn=true`),
      apiCdn(`abc/applets/collins/batch/vocabulary_examples?ids=${id}&use_cdn=true&limit_per_senses=2`),
    ]);
    if (seq === studySearchDetailSeq && !studySearchDetail.hidden) {
      const hasCollins = renderStudySearchCollins(collinsSenses, collinsExamples);
      if (hasCollins && detailDictionaryPreference() === 'detail_collins') setStudySearchDictionary('collins');
    }
  } catch {
    renderStudySearchCollins(null, []);
  }
}

function openStudySearchDetail(item) {
  studySearchCurrentItem = item;
  addStudySearchHistory(item.word);
  studySearch.hidden = true;
  studySearchDetail.hidden = false;
  document.querySelector('#studySearchCollinsTab').hidden = collinsAccessEnabled === false;
  setStudySearchDictionary('shanbay');
  document.querySelector('#studySearchWord').textContent = item.word || '';
  document.querySelector('#studySearchIpa').textContent = '';
  document.querySelector('#studySearchLabels').replaceChildren();
  document.querySelector('#studySearchRootsCard').hidden = true;
  document.querySelector('#studySearchDerivedCard').hidden = true;
  document.querySelector('#studySearchPhraseCard').hidden = true;
  document.querySelector('#studySearchSynonymCard').hidden = true;
  document.querySelector('#studySearchNotesCard').hidden = true;
  studySearchWordAudioUrl = '';
  setStudySearchCollectionVisual(false, true);
  renderStudySearchShanbay(localSearchSenses(item), []);
  renderStudySearchCollins(null, []);
  document.querySelector('#studySearchDetail .study-search-detail__scroll').scrollTop = 0;
  loadStudySearchDetail(item);
  void loadStudySearchCollectionState(item.vocabularyId);
}

studySearchInput.addEventListener('input', () => {
  window.clearTimeout(studySearchTimer);
  studySearchTimer = window.setTimeout(() => runStudySearch(studySearchInput.value), 180);
});
studySearchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    runStudySearch(studySearchInput.value);
  }
});
studySearchClear.addEventListener('click', () => {
  studySearchInput.value = '';
  studySearchClear.hidden = true;
  runStudySearch('');
  studySearchInput.focus();
});
document.querySelector('#studySearchCancel').addEventListener('click', closeStudySearch);
document.querySelector('#studySearchGeneral').addEventListener('click', () => setStudySearchMode('general'));
document.querySelector('#studySearchBook').addEventListener('click', () => setStudySearchMode('book'));
document.querySelector('#studySearchClearHistory').addEventListener('click', () => {
  writeStudySearchHistory([]);
  renderStudySearchHistory();
});
const studySearchButton = document.querySelector('#studySearchButton');
['mousedown', 'touchstart'].forEach((eventName) => {
  studySearchButton.addEventListener(eventName, () => {
    pendingStudySelectedText = String(window.getSelection()?.toString() || '').trim();
  }, { passive: true });
});
studySearchButton.addEventListener('click', openStudySearch);
document.querySelector('#studySearchDetailBack').addEventListener('click', () => {
  studySearchDetail.hidden = true;
  studySearch.hidden = false;
  studySearchInput.focus();
});
document.querySelector('#studySearchDetailSettings').addEventListener('click', () => toggleStudyQuickMenu(true));
document.querySelector('#studySearchWordAudio').addEventListener('click', () => {
  if (studySearchWordAudioUrl) playUrl(studySearchWordAudioUrl, '\u5355\u8bcd');
});

function setStudySearchCollectionVisual(collected, busy = false) {
  const button = document.querySelector('#studySearchAddNotebook');
  button.textContent = collected ? '\u79fb\u51fa\u751f\u8bcd\u672c' : '\u52a0\u5165\u751f\u8bcd\u672c';
  button.dataset.collected = String(Boolean(collected));
  button.setAttribute('aria-pressed', String(Boolean(collected)));
  button.disabled = Boolean(busy || studySearchCollectionBusy);
}

async function loadStudySearchCollectionState(vocabularyId, detailToken = studySearchDetailSeq) {
  if (!vocabularyId) return;
  const token = ++studySearchCollectionToken;
  setStudySearchCollectionVisual(studySearchCollectionStates.get(vocabularyId) === true, true);
  try {
    const payload = await apiJSON(`wordscollection/words_check?vocab_ids=${encodeURIComponent(vocabularyId)}`, {}, 10000);
    const row = (payload?.objects || []).find((entry) => entry.vocab_id === vocabularyId) || payload?.objects?.[0];
    const exists = Boolean(row?.exists);
    studySearchCollectionStates.set(vocabularyId, exists);
    if (token === studySearchCollectionToken && detailToken === studySearchDetailSeq && studySearchCurrentItem?.vocabularyId === vocabularyId) {
      setStudySearchCollectionVisual(exists, false);
    }
  } catch {
    if (token === studySearchCollectionToken && detailToken === studySearchDetailSeq && studySearchCurrentItem?.vocabularyId === vocabularyId) {
      setStudySearchCollectionVisual(studySearchCollectionStates.get(vocabularyId) === true, false);
    }
  }
}

async function toggleStudySearchCollection() {
  const vocabularyId = studySearchCurrentItem?.vocabularyId;
  if (!vocabularyId || studySearchCollectionBusy) return;
  if (!studySearchCollectionStates.has(vocabularyId)) {
    await loadStudySearchCollectionState(vocabularyId);
    if (!studySearchCollectionStates.has(vocabularyId)) return;
  }
  const isCollected = studySearchCollectionStates.get(vocabularyId) === true;
  studySearchCollectionBusy = true;
  setStudySearchCollectionVisual(isCollected, true);
  try {
    if (isCollected) {
      await apiJSON('wordscollection/words?book_type=0', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ vocab_ids: [vocabularyId] }),
      }, 10000);
    } else {
      await apiJSON('wordscollection/words?book_type=0', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ business_id: COLLECTION_BUSINESS_ID, vocab_id: vocabularyId }),
      }, 10000);
    }
    studySearchCollectionStates.set(vocabularyId, !isCollected);
    setStudySearchCollectionVisual(!isCollected, false);
  } catch (error) {
    studySearchCollectionStates.set(vocabularyId, isCollected);
    setStudySearchCollectionVisual(isCollected, false);
    void 0;
  } finally {
    studySearchCollectionBusy = false;
    if (studySearchCurrentItem?.vocabularyId === vocabularyId) {
      setStudySearchCollectionVisual(studySearchCollectionStates.get(vocabularyId) === true, false);
    }
  }
}
document.querySelector('#studySearchShanbayTab').addEventListener('click', () => setStudySearchDictionary('shanbay', true));
document.querySelector('#studySearchCollinsTab').addEventListener('click', () => setStudySearchDictionary('collins', true));
document.querySelector('#studySearchAddNotebook').addEventListener('click', toggleStudySearchCollection);
document.querySelector('#studySearchAskAi').addEventListener('click', () => openAiAsk(studySearchCurrentItem, 'search-detail'));
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!document.querySelector('#aiAskDialog').hidden) {
    closeAiAsk();
    return;
  }
  if (!studySearchDetail.hidden) {
    studySearchDetail.hidden = true;
    studySearch.hidden = false;
  } else if (!studySearch.hidden) {
    closeStudySearch();
  }
});

const examFrequencyTipButton = document.querySelector('#examFrequencyTip');
const examFrequencyTipPopover = document.querySelector('#examFrequencyTipPopover');
let examFrequencyTipTimer = 0;

function hideExamFrequencyTip() {
  window.clearTimeout(examFrequencyTipTimer);
  examFrequencyTipPopover.hidden = true;
  examFrequencyTipButton.setAttribute('aria-expanded', 'false');
}

function showExamFrequencyTip() {
  window.clearTimeout(examFrequencyTipTimer);
  examFrequencyTipPopover.hidden = false;
  examFrequencyTipButton.setAttribute('aria-expanded', 'true');
  examFrequencyTipTimer = window.setTimeout(hideExamFrequencyTip, 3000);
}

examFrequencyTipButton.addEventListener('click', showExamFrequencyTip);
document.addEventListener('click', (event) => {
  if (examFrequencyTipPopover.hidden) return;
  if (examFrequencyTipButton.contains(event.target) || examFrequencyTipPopover.contains(event.target)) return;
  hideExamFrequencyTip();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !examFrequencyTipPopover.hidden) hideExamFrequencyTip();
});

const NOTE_PREFERENCE_KEY_PREFIX = 'shanbei.study.note-preference.v2.';
const LEGACY_NOTE_PREFERENCE_KEY = 'shanbei.study.note-preference.v1';
let notePreferenceUserId = '';
let notePreferenceReady = null;
const NOTE_TYPE_OPTIONS = [
  { id: 'analysis', label: String.fromCharCode(0x8fa8, 0x6790) },
  { id: 'form', label: String.fromCharCode(0x53d8, 0x5f62) },
  { id: 'image', label: String.fromCharCode(0x56fe, 0x7247) },
  { id: 'homophone', label: String.fromCharCode(0x8c10, 0x97f3) },
  { id: 'top1', label: `${String.fromCharCode(0x5171, 0x521b, 0x7b14, 0x8bb0)}Top1` },
  { id: 'top2', label: `${String.fromCharCode(0x5171, 0x521b, 0x7b14, 0x8bb0)}Top2` },
];
const DEFAULT_NOTE_PREFERENCE = ['analysis', 'top1'];
let notePreference = [...DEFAULT_NOTE_PREFERENCE];
let draggedNoteType = '';

function notePreferenceStorageKey() {
  return notePreferenceUserId ? `${NOTE_PREFERENCE_KEY_PREFIX}${notePreferenceUserId}` : '';
}

function loadNotePreference() {
  const storageKey = notePreferenceStorageKey();
  if (!storageKey) {
    notePreference = [...DEFAULT_NOTE_PREFERENCE];
    return;
  }
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (Array.isArray(stored)) {
      notePreference = stored.filter((id) => NOTE_TYPE_OPTIONS.some((option) => option.id === id));
    } else {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_NOTE_PREFERENCE_KEY) || 'null');
      notePreference = Array.isArray(legacy)
        ? legacy.filter((id) => NOTE_TYPE_OPTIONS.some((option) => option.id === id))
        : [...DEFAULT_NOTE_PREFERENCE];
      saveNotePreference();
    }
  } catch {
    notePreference = [...DEFAULT_NOTE_PREFERENCE];
  }
}

function saveNotePreference() {
  const storageKey = notePreferenceStorageKey();
  if (!storageKey) return;
  try { localStorage.setItem(storageKey, JSON.stringify(notePreference)); } catch {}
}

async function initializeNotePreference() {
  try {
    const user = await apiJSON('bayuser/user_detail', {}, 10000);
    notePreferenceUserId = String(user?.id || user?.user_id || '');
  } catch {
    notePreferenceUserId = '';
  }
  loadNotePreference();
  if (studyWords.length) renderNotes(studyWords[currentIndex]);
}

function noteOption(id) {
  return NOTE_TYPE_OPTIONS.find((option) => option.id === id);
}

function toggleNoteType(id) {
  if (notePreference.includes(id)) notePreference = notePreference.filter((value) => value !== id);
  else notePreference.push(id);
  saveNotePreference();
  renderNotePreference();
  renderNotes(studyWords[currentIndex]);
}

function renderNotePreference() {
  const selected = document.querySelector('#notePrefSelected');
  const candidates = document.querySelector('#notePrefCandidates');
  selected.replaceChildren(...notePreference.map((id) => {
    const option = noteOption(id);
    if (!option) return null;
    const chip = androidElement('button', 'chip_root', 'study-note-pref-chip is-selected');
    chip.type = 'button';
    chip.draggable = true;
    chip.dataset.noteType = id;
    chip.append(androidElement('span', 'chip_handle', 'study-note-pref-chip__handle', '\u22ee\u22ee'));
    chip.append(androidElement('span', 'chip_text', '', option.label));
    chip.addEventListener('click', () => toggleNoteType(id));
    chip.addEventListener('dragstart', () => { draggedNoteType = id; });
    chip.addEventListener('dragover', (event) => event.preventDefault());
    chip.addEventListener('drop', (event) => {
      event.preventDefault();
      if (!draggedNoteType || draggedNoteType === id) return;
      const next = notePreference.filter((value) => value !== draggedNoteType);
      next.splice(next.indexOf(id), 0, draggedNoteType);
      notePreference = next;
      draggedNoteType = '';
      saveNotePreference();
      renderNotePreference();
      renderNotes(studyWords[currentIndex]);
    });
    return chip;
  }).filter(Boolean));
  candidates.replaceChildren(...NOTE_TYPE_OPTIONS.map((option) => {
    const selectedType = notePreference.includes(option.id);
    const chip = androidElement('button', 'chip_root', `study-note-pref-chip${selectedType ? ' is-selected' : ''}`);
    chip.type = 'button';
    chip.dataset.noteType = option.id;
    chip.append(androidElement('span', 'chip_text', '', option.label));
    if (selectedType) {
      const marker = androidElement('span', 'chip_check', 'study-note-pref-chip__check');
      marker.append(assetImage('/apk-resources/res/drawable-h5/biz_words_study_note_type_chip_check.svg'));
      chip.append(marker);
    }
    chip.addEventListener('click', () => toggleNoteType(option.id));
    return chip;
  }));
}

async function openNotePreference() {
  if (notePreferenceReady) await notePreferenceReady;
  closeStudySettings();
  closeStudySearch();
  document.querySelector('#studyNotePrefBackdrop').hidden = false;
  document.querySelector('#studyNotePreferenceSheet').hidden = false;
  renderNotePreference();
}

function closeNotePreference() {
  document.querySelector('#studyNotePrefBackdrop').hidden = true;
  document.querySelector('#studyNotePreferenceSheet').hidden = true;
}

notePreferenceReady = initializeNotePreference();
document.querySelector('#notePreferenceButton').addEventListener('click', openNotePreference);
document.querySelector('#studyNotePrefBackdrop').addEventListener('click', closeNotePreference);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !document.querySelector('#studyNotePreferenceSheet').hidden) closeNotePreference();
});

function showToast(message) {
  window.clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function markHinted() {
  hintedWords.add(currentIndex);
}

function resetPromptState() {
  setSchedulerUnscheduled('default');
  const spellSelected = studySettings.studyMode === 'spell';
  const wordSpellSelected = spellSelected && studySettings.spellMode === 'word';
  app.dataset.studyState = wordSpellSelected ? 'spell-word' : (spellSelected ? 'spell-example' : 'prompt');
  promptRead.hidden = spellSelected;
  if (spellState) spellState.hidden = !spellSelected || wordSpellSelected || app.classList.contains('is-detail') || app.classList.contains('is-finish');
  if (spellWordState) spellWordState.hidden = !wordSpellSelected || app.classList.contains('is-detail') || app.classList.contains('is-finish');
  revealButton.hidden = spellSelected;
  hintState.hidden = true;
  answerUnknown.textContent = '不认识';
  answerKnown.textContent = '我认识';
}

function showHint() {
  app.classList.remove('is-detail', 'is-finish');
  finishState.hidden = true;
  detailState.hidden = true;
  promptRead.hidden = false;
  revealButton.hidden = true;
  hintState.hidden = false;
  answerUnknown.textContent = '没想起来';
  answerKnown.textContent = '想起来了';
  app.dataset.studyState = 'hint';
  loadCollectionState();
}

function setCollectionVisual(collected, busy = false) {
  if (!studyCollectButton) return;
  app.classList.toggle('has-collected-word', Boolean(collected));
  const image = studyCollectButton.querySelector('img');
  if (image) image.src = collected ? COLLECTION_COLLECTED_ICON : COLLECTION_UNCOLLECTED_ICON;
  studyCollectButton.classList.toggle('is-collected', Boolean(collected));
  studyCollectButton.setAttribute('aria-pressed', String(Boolean(collected)));
  studyCollectButton.dataset.busy = String(Boolean(busy));
  studyCollectButton.disabled = Boolean(busy || collectionBusy);
}

async function loadCollectionState(item = studyWords[currentIndex]) {
  const vocabularyId = item?.vocabId;
  if (!vocabularyId) return;
  const token = ++collectionCheckToken;
  setCollectionVisual(collectionStates.get(vocabularyId) === true, true);
  try {
    const payload = await apiJSON(`wordscollection/words_check?vocab_ids=${encodeURIComponent(vocabularyId)}`, {}, 10000);
    const row = (payload?.objects || []).find((entry) => entry.vocab_id === vocabularyId) || payload?.objects?.[0];
    const exists = Boolean(row?.exists);
    collectionStates.set(vocabularyId, exists);
    if (token === collectionCheckToken && studyWords[currentIndex]?.vocabId === vocabularyId) {
      setCollectionVisual(exists, false);
    }
  } catch {
    if (token === collectionCheckToken && studyWords[currentIndex]?.vocabId === vocabularyId) {
      setCollectionVisual(collectionStates.get(vocabularyId) === true, false);
    }
  }
}

async function toggleCollection() {
  const item = studyWords[currentIndex];
  const vocabularyId = item?.vocabId;
  if (!vocabularyId || collectionBusy || studyCollectButton?.dataset.busy === 'true') return;
  if (!collectionStates.has(vocabularyId)) {
    await loadCollectionState(item);
    if (!collectionStates.has(vocabularyId)) return;
  }
  const isCollected = collectionStates.get(vocabularyId) === true;
  collectionBusy = true;
  setCollectionVisual(isCollected, false);
  try {
    if (isCollected) {
      await apiJSON('wordscollection/words?book_type=0', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ vocab_ids: [vocabularyId] }),
      }, 10000);
    } else {
      await apiJSON('wordscollection/words?book_type=0', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ business_id: COLLECTION_BUSINESS_ID, vocab_id: vocabularyId }),
      }, 10000);
    }
    collectionStates.set(vocabularyId, !isCollected);
    setCollectionVisual(!isCollected, false);
  } catch (error) {
    showToast('设置失败，请稍后重试');
    setCollectionVisual(isCollected, false);
  } finally {
    collectionBusy = false;
    if (studyWords[currentIndex]?.vocabId === vocabularyId) {
      setCollectionVisual(collectionStates.get(vocabularyId) === true, false);
    }
  }
}

function revealDefinition() {
  app.classList.remove('is-finish');
  finishState.hidden = true;
  hintState.hidden = true;
  app.classList.add('is-detail');
  detailState.hidden = false;
  app.dataset.studyState = 'detail';
  detailScroll.scrollTop = 0;
  playDetailAutoAudio();
}

function hideDetail() {
  app.classList.remove('is-detail');
  detailState.hidden = true;
  resetPromptState();
}

function setText(selector, text) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = text || '';
  });
}

function renderPokedexStudyStats() {
  const stats = pokedexStudyStats || { seen: 0, total: 0 };
  setText('[data-android-id="com.shanbay.sentence:id/tv_tip_review"]', '已过招');
  setText('[data-android-id="com.shanbay.sentence:id/tv_progress_review"]', `${stats.seen || 0}/${stats.total || 0}`);
  setText('[data-android-id="com.shanbay.sentence:id/tv_tip_new"]', '');
  setText('[data-android-id="com.shanbay.sentence:id/tv_progress_new"]', '');
  setText('[data-android-id="com.shanbay.sentence:id/tv_tip_duration"]', '');
  setText('[data-android-id="com.shanbay.sentence:id/tv_duration"]', '');
  setText('[data-android-id="com.shanbay.sentence:id/tv_duration_unit"]', '');
}

function adjustPokedexStudyStats(before, after) {
  if (!pokedexStudyStats) return;
  pokedexStudyStats.seen = Math.max(0, Number(pokedexStudyStats.seen || 0) + Number(after.seen) - Number(before.seen));
  renderPokedexStudyStats();
}

function pokedexItemState(item) {
  return {
    seen: Boolean(item?.pokedexSeen),
  };
}

function updateStudyProgress() {
  const status = document.querySelector('#promptStatus');
  status?.classList.toggle('is-pokedex', Boolean(POKEDEX_CATEGORY_ID));
  if (POKEDEX_CATEGORY_ID) {
    renderPokedexStudyStats();
    const completed = studyWords.filter((word) => word.studyResult).length;
    const ratio = studyWords.length ? Math.min(1, completed / studyWords.length) : 0;
    app.style.setProperty('--study-progress', `${(ratio * 100).toFixed(4)}%`);
    return;
  }
  const rows = studyWords.map((item) => item.studySync).filter(Boolean);
  const reviewTotal = rows.filter((item) => item.type === 1).length;
  const newTotal = rows.filter((item) => item.type === 0).length;
  const reviewDone = rows.filter((item) => item.type === 1 && studyWords.some((word) => word.studySync === item && word.studyResult)).length;
  const newDone = rows.filter((item) => item.type === 0 && studyWords.some((word) => word.studySync === item && word.studyResult)).length;
  setText('[data-android-id="com.shanbay.sentence:id/tv_progress_review"]', `${reviewDone}/${reviewTotal}`);
  setText('[data-android-id="com.shanbay.sentence:id/tv_progress_new"]', `${newDone}/${newTotal}`);
  const completed = rows.filter((item) => studyWords.some((word) => word.studySync === item && word.studyResult)).length;
  const ratio = studyWords.length ? Math.min(1, completed / studyWords.length) : 0;
  app.style.setProperty('--study-progress', `${(ratio * 100).toFixed(4)}%`);
}

function formatIpa(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  return text.startsWith('/') && text.endsWith('/') ? text : `/${text.replace(/^\/+|\/+$/g, '')}/`;
}

function stripVocabMarkup(html) {
  const div = document.createElement('div');
  div.innerHTML = (html || '').replace(/<vocab[^>]*>/g, '').replace(/<\/vocab>/g, '');
  return div.textContent || '';
}

function escapeHtml(value) {
  return String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function renderSelectableText(value) {
  const source = String(value || '');
  const parts = source.split(/([A-Za-z]+(?:['?\-][A-Za-z]+)*)/g);
  return parts.map((part, index) => {
    if (index % 2 === 0) return escapeHtml(part);
    return `<span class="word-selection-token" data-lookup-word="${escapeHtml(part)}">${escapeHtml(part)}</span>`;
  }).join('');
}

function renderVocabMarkup(value) {
  const source = String(value || '');
  const tokenPattern = /<vocab[^>]*>([\s\S]*?)<\/vocab>/gi;
  let result = '';
  let cursor = 0;
  for (const match of source.matchAll(tokenPattern)) {
    result += renderSelectableText(source.slice(cursor, match.index));
    const token = match[1];
    result += `<em class="word-selection-token is-vocab" data-lookup-word="${escapeHtml(token)}">${escapeHtml(token)}</em>`;
    cursor = match.index + match[0].length;
  }
  result += renderSelectableText(source.slice(cursor));
  return result;
}

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function assetImage(src) {
  const image = element('img');
  image.src = src;
  image.alt = '';
  return image;
}
function androidElement(tag, id, className = '', text = '') {
  const node = element(tag, className, text);
  node.dataset.androidId = `com.shanbay.sentence:id/${id}`;
  return node;
}

async function apiCdn(url) {
  const requestUrl = /^(?:https?:|\/|\.\/)/.test(url) ? url : `/shanbay-api/${url}`;
  const response = await fetch(requestUrl, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${response.status} ${requestUrl}`);
  const data = await response.json();
  if (!Array.isArray(data?.cdn_urls) || !data.cdn_urls.length) return data;
  const cdnResponse = await fetch(`/cdn-proxy?url=${encodeURIComponent(data.cdn_urls[0])}`, { cache: 'no-store' });
  if (!cdnResponse.ok) throw new Error(`${cdnResponse.status} cdn-proxy`);
  return cdnResponse.json();
}

function renderRoots(item) {
  const rootList = document.querySelector('#rootList');
  const rootCard = rootList.closest('.info-card');
  rootList.replaceChildren(...(item.roots || []).map((root) => {
    const row = element('div', 'root-line');
    const head = element('div', 'root-line__head');
    const rootType = root.rootType === 'base' ? '\u8bcd\u6839' : root.rootType === 'prefix' ? '\u524d\u7f00' : '\u540e\u7f00';
    const tag = androidElement('span', 'tv_root_type', 'root-tag', rootType);
    const name = androidElement('b', 'tv_content', '', root.content || '');
    head.append(tag, name);
    const meaningRow = androidElement('div', 'll_def_cn_wrapper', 'root-line__definition');
    meaningRow.append(
      androidElement('span', 'tv_part', 'root-part', root.part || ''),
      androidElement('p', 'tv_def_cn', '', root.definitionCn || root.meaningCn || ''),
    );
    const look = androidElement('span', 'iv_look', 'root-look');
    look.setAttribute('aria-label', '查看词根详情');
    look.hidden = true;
    row.append(head, meaningRow, look);
    return row;
  }));
  rootCard.hidden = !(item.roots || []).length;
}

function renderDerivedWords(item) {
  const list = document.querySelector('#derivedWordList');
  const card = list.closest('.info-card');
  const currentWord = String(item.word || '').toLowerCase();
  const derived = (item.wordTree || []).filter((word) => (
    word.word && word.word.toLowerCase() !== currentWord && word.vocabularyId !== item.vocabId
  ));
  list.replaceChildren(...derived.map((word) => {
    const row = element('div', 'derived-word');
    const name = androidElement('b', 'tv_affix', '', word.word);
    const definition = word.definitions?.[0] || {};
    const definitionRow = element('div', 'derived-word__definition');
    definitionRow.append(
      androidElement('span', 'tv_part', '', definition.pos || ''),
      androidElement('p', 'tv_affix_definition', '', stripVocabMarkup(definition.definitionCn || word.definition)),
    );
    row.append(name, definitionRow);
    return row;
  }));
  card.hidden = derived.length === 0;
}

function orderedNotesForPreference(notes) {
  const userNotes = notes.filter((note) => note.type === 4 || note.type === 5);
  const selected = [];
  const append = (note) => {
    if (note && !selected.includes(note)) selected.push(note);
  };
  notePreference.forEach((preference) => {
    if (preference === 'analysis') notes.filter((note) => note.officialLabel === '\u8fa8\u6790').forEach(append);
    if (preference === 'form') notes.filter((note) => note.officialLabel === '\u53d8\u5f62').forEach(append);
    if (preference === 'image') notes.filter((note) => note.officialLabel === '\u56fe\u7247' || note.mediaUrls.length > 0).forEach(append);
    if (preference === 'homophone') notes.filter((note) => note.officialLabel === '\u8c10\u97f3').forEach(append);
    if (preference === 'top1') append(userNotes[0]);
    if (preference === 'top2') append(userNotes[1]);
  });
  return selected;
}

function isOfficialNoteType(type) {
  return type === 1 || type === 2;
}

function renderNotes(item) {
  const list = document.querySelector('#noteList');
  const card = list.closest('.notes-card');
  const notes = orderedNotesForPreference(item?.notes || []);
  list.replaceChildren(...notes.map((note) => {
    const entry = element('article', 'note-entry');
    const row = element('div', 'note-row');
    const content = androidElement('p', 'tv_note_content', '', note.content || '');
    const star = androidElement('button', 'iv_note_star');
    star.type = 'button';
    updateNoteStar(star, note);
    star.addEventListener('click', () => toggleNoteFavorite(note, star));
    row.append(content, star);
    entry.append(row);
    if (note.mediaUrls.length) {
      const media = element('div', 'note-media');
      note.mediaUrls.forEach((url) => {
        const image = element('img');
        image.src = url;
        image.alt = '';
        media.append(image);
      });
      entry.append(media);
    }
    if (note.officialLabel) {
      const official = element('div', 'official-row');
      official.append(
        androidElement('span', 'tv_official', '', '\u6247\u8d1d\u5b98\u65b9'),
        androidElement('span', 'tv_official_type', '', note.officialLabel),
      );
      entry.append(official);
    }
    if (note.author) {
      entry.append(androidElement('p', 'tv_note_author', 'note-author', `\u4f5c\u8005\uff1a${note.author}`));
    }
    appendNoteExamineBadge(entry, note);
    return entry;
  }));
  card.hidden = notes.length === 0;
}
function updateNoteStar(star, note) {
  const collected = Boolean(note.collectionId);
  const icon = assetImage(collected
    ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_note_icon_star_light_v2.webp'
    : '/apk-resources/res/drawable-xxhdpi/biz_words_study_note_icon_star_dark_v2.webp');
  star.replaceChildren(icon);
  star.dataset.collected = String(collected);
  star.setAttribute('aria-label', collected ? '\u53d6\u6d88\u6536\u85cf\u7b14\u8bb0' : '\u6536\u85cf\u7b14\u8bb0');
}

async function toggleNoteFavorite(note, star) {
  const wasCollected = Boolean(note.collectionId);
  const isOfficial = isOfficialNoteType(note.type);
  star.disabled = true;
  try {
    if (wasCollected) {
      await apiJSON(`wordsapp/user_vocab_notes/${encodeURIComponent(note.collectionId)}?is_official=${isOfficial}`, {
        method: 'DELETE',
      }, 10000);
      note.collectionId = '';
    } else {
      const payload = await apiJSON('wordsapp/vocab_notes/collect/v2', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ is_official: isOfficial, vocab_note_id: note.originalId || note.id }),
      }, 10000);
      note.collectionId = payload?.id || note.id;
      note.type = Number(payload?.type) || note.type;
    }
    updateNoteStar(star, note);
  } catch (error) {
    note.collectionId = wasCollected ? note.collectionId : '';
    updateNoteStar(star, note);
    void 0;
  } finally {
    star.disabled = false;
  }
}

function markdownToText(value) {
  return String(value || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/^>\s?/gm, '');
}

function renderMnemonics(item) {
  const list = document.querySelector('#mnemonicList');
  const card = document.querySelector('#mnemonicCard');
  list.replaceChildren(...(item.mnemonic || []).map((entry) => {
    const article = element('article', 'mnemonic-entry');
    if (entry.tag) article.append(element('span', 'mnemonic-tag', entry.tag));
    article.append(element('p', 'mnemonic-content', markdownToText(entry.markdownContent)));
    return article;
  }));
  card.hidden = !(item.mnemonic || []).length;
}

function renderExam(item) {
  const card = document.querySelector('#examCard');
  const frequencyRows = item?.examFrequency?.freqs || [];
  const examples = item?.pastExam || [];
  const total = frequencyRows.reduce((sum, entry) => sum + (Number(entry.freq) || 0), 0)
    || examples.reduce((sum, entry) => sum + (Number(entry.senseFrequency) || 0), 0);
  card.hidden = total === 0 && examples.length === 0;
  if (card.hidden) return;
  const frequency = document.querySelector('#examFrequency');
  frequency.hidden = total === 0;
  document.querySelector('#examCount').textContent = String(total);
  const list = document.querySelector('#pastExamList');
  const visibleExamples = examExpanded ? examples.slice(0, 3) : examples.slice(0, 1);
  list.replaceChildren(...visibleExamples.map((example) => {
    const article = element('article', 'exam-past-item');
    if (example.sensePos || example.senseCn) {
      const sense = androidElement('div', 'sense_wrapper', 'exam-past-item__sense');
      sense.append(
        androidElement('span', 'tv_part', '', example.sensePos || ''),
        androidElement('strong', 'tv_sense_cn', '', example.senseCn || ''),
      );
      article.append(sense);
    }
    if (Number(example.senseFrequency) > 0) {
      const rating = androidElement('div', 'layout_frequency', 'exam-past-item__rating');
      const counts = androidElement('div', 'll_freq_counts', 'exam-past-item__counts');
      counts.append(
        androidElement('span', 'tv_exam_frequency_title', '', '\u51fa\u73b0'),
        androidElement('strong', 'tv_exam_frequency_tip', '', String(example.senseFrequency)),
        androidElement('span', 'tv_exam_frequency_unit', '', '\u6b21'),
      );
      rating.append(counts);
      article.append(rating);
    }
    const exampleRow = androidElement('div', 'll_example', 'exam-past-item__example');
    const exampleEn = androidElement('p', 'tv_example_en', 'exam-past-item__en');
    exampleEn.innerHTML = renderVocabMarkup(example.contentEn);
    exampleRow.append(exampleEn);
    const audioUrl = example.audioUs || example.audioUk;
    if (audioUrl) {
      const audio = androidElement('button', 'iv_audio', 'exam-past-item__audio');
      audio.append(assetImage('/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp'));
      audio.type = 'button';
      audio.setAttribute('aria-label', '\u771f\u9898\u4f8b\u53e5\u53d1\u97f3');
      audio.addEventListener('click', () => playUrl(audioUrl, '\u771f\u9898\u4f8b\u53e5'));
      exampleRow.append(audio);
    }
    article.append(
      exampleRow,
      androidElement('p', 'tv_example_cn', 'exam-past-item__cn', example.contentCn || ''),
    );
    const footer = element('div', 'exam-past-item__footer');
    footer.append(
      androidElement('span', 'tv_source', '', '\u25c6 \u6765\u6e90\uff1a'),
      androidElement('span', 'tv_ext_source', 'exam-past-item__source', example.sourceName || example.year || ''),
    );
    article.append(footer);
    return article;
  }));
  document.querySelector('#examExpand')?.remove();
  if (examples.length > 1) {
    const expand = element('button', 'exam-expand', examExpanded ? '\u6536\u8d77' : '\u5c55\u5f00');
    expand.id = 'examExpand';
    expand.type = 'button';
    expand.setAttribute('aria-expanded', String(examExpanded));
    expand.dataset.androidId = 'com.shanbay.sentence:id/tv_expand';
    expand.addEventListener('click', () => {
      examExpanded = !examExpanded;
      renderExam(item);
    });
    list.after(expand);
  }
}

function renderPhrases(item) {
  const list = document.querySelector('#phraseList');
  const card = document.querySelector('#phraseCard');
  const phrases = item.phrase?.phrases || [];
  list.replaceChildren(...phrases.map((phrase) => {
    const article = element('article', 'phrase-entry');
    article.append(androidElement('strong', 'tv_phrase', '', phrase.content || ''));
    const definition = phrase.senses?.[0]?.definitionCn || '';
    if (definition) article.append(androidElement('p', 'tv_phrase_translation', '', definition));
    const tags = Array.isArray(phrase.tags) ? phrase.tags.filter(Boolean) : [];
    if (tags.length) {
      const tagWrap = androidElement('span', 'bl_phrase_tag', 'phrase-tag');
      tagWrap.append(androidElement('small', 'tv_phrase_tag', '', String(tags[0])));
      article.append(tagWrap);
    }
    return article;
  }));
  card.hidden = phrases.length === 0;
}

function renderSynonyms(item) {
  const list = document.querySelector('#synonymList');
  const card = document.querySelector('#synonymCard');
  const groups = item.synonyms || [];
  list.replaceChildren(...groups.map((group) => {
    const row = element('div', 'synonym-row');
    row.append(
      androidElement('span', 'tv_pos', 'synonym-pos', group.pos || ''),
      androidElement('p', 'tv_synonyms', 'synonym-words', (group.words || []).join('  |  ')),
    );
    return row;
  }));
  card.hidden = groups.length === 0;
}

function renderSenses(item) {
  const container = document.querySelector('#senseWrapper');
  const senseRows = item.senses || [];
  const orderedSenses = [
    ...senseRows.filter((sense) => (sense.extExampleIds || []).length),
    ...senseRows.filter((sense) => !(sense.extExampleIds || []).length),
  ];
  const groups = new Map();
  orderedSenses.forEach((sense) => {
    const pos = sense.pos || '';
    if (!groups.has(pos)) groups.set(pos, []);
    groups.get(pos).push(sense);
  });
  container.replaceChildren(...[...groups.entries()].map(([pos, senses], index) => {
    const row = element('div', 'pos-definition');
    if (senses.some((sense) => (sense.extExampleIds || []).length)) row.classList.add('has-example');
    const part = androidElement('span', 'tv_part', 'sense-part', pos);
    const definition = androidElement('span', 'item_define', 'sense-definition',
      senses.map((sense) => sense.definitionCn || '').filter(Boolean).join('\uff1b'));
    if (index === 0) {
      part.id = 'shanbayPart';
      definition.id = 'shanbayDefinitionCn';
    }
    row.append(part, definition);
    return row;
  }));
}

function renderExamples(item) {
  const list = document.querySelector('#exampleList');
  const examples = (item.examples || []).filter((example) => example.contentEn || example.contentCn);
  list.replaceChildren(...examples.map((example, index) => {
    const row = element('article', 'dictionary-example');
    const en = androidElement('p', 'tv_example_en', 'dictionary-example__en');
    en.innerHTML = renderVocabMarkup(example.contentEn);
    const cn = androidElement('p', 'tv_example_cn', 'dictionary-example__cn', example.contentCn || '');
    row.append(en, cn);
    const audioUrl = example.audioUs || example.audioUk;
    if (audioUrl) {
      const button = element('button', 'dictionary-example__audio');
      button.type = 'button';
      button.dataset.audioUrl = audioUrl;
      button.setAttribute('aria-label', '\u4f8b\u53e5\u53d1\u97f3');
      button.dataset.androidId = 'com.shanbay.sentence:id/iv_audio';
      const icon = element('img');
      icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_audio_v2.webp';
      icon.alt = '';
      button.append(icon);
      if (index === 0) button.id = 'exampleAudio';
      row.append(button);
    }
    return row;
  }));
}

function renderCollins(item) {
  const collins = item.collins || {};
  const cnDefinitions = collins.definitions?.cn || [];
  const enDefinitions = collins.definitions?.enV2 || collins.definitions?.en || [];
  const cn = cnDefinitions[0] || {};
  const en = enDefinitions[0] || {};
  const examples = collins.examples || [];
  const example = examples[0] || {};
  const hasCollinsData = Boolean(cn.def || en.def || collins.content || examples.length);
  const hasCollins = hasCollinsData && collinsAccessEnabled !== false;
  const cnEnabled = collinsChineseEnabled();
  collinsCurrentHasData = hasCollins;
  document.querySelector('#collinsDefinitionCn').hidden = !cnEnabled;

  document.querySelector('#collinsPart').textContent = cn.pos || '';
  document.querySelector('#collinsDefinitionCn').textContent = cnEnabled ? (cn.def || '') : '';
  document.querySelector('#collinsContent').textContent = stripVocabMarkup(en.def || collins.content || '');
  document.querySelector('#collinsExampleEn').innerHTML = renderVocabMarkup(example.contentEn || '');
  document.querySelector('#collinsExampleCn').textContent = cnEnabled ? (example.contentCn || '') : '';
  collinsExampleAudioUrl = example.audioUs || example.audioUk || '';
  const extra = document.querySelector('#collinsExtra');
  const extraItems = [];
  enDefinitions.slice(1).forEach((definition, index) => {
    const block = element('div', 'collins-extra-block');
    block.append(element('p', 'collins-english', stripVocabMarkup(definition.def || '')));
    const translated = cnDefinitions[index + 1]?.def;
    if (translated && cnEnabled) block.append(element('p', 'example-cn', translated));
    extraItems.push(block);
  });
  examples.slice(1, 4).forEach((entry) => {
    const block = element('div', 'collins-extra-block');
    block.append(element('p', 'example-line', stripVocabMarkup(entry.contentEn || '')));
    if (entry.contentCn && cnEnabled) block.append(element('p', 'example-cn', entry.contentCn));
    extraItems.push(block);
  });
  extra.replaceChildren(...extraItems);
  collinsTab.hidden = !hasCollins;
  if (!hasCollins) setDictionary('shanbay');
}

async function loadFrequency(item) {
  const label = document.querySelector('#collinsFrequency');
  label.hidden = true;
  if (!item?.vocabId) return;
  try {
    const data = await apiCdn(`/shanbay-api/abc/applets/collins/batch/vocabulary_freqs?ids=${encodeURIComponent(item.vocabId)}&use_cdn=true`);
    const frequency = Array.isArray(data) ? data[0]?.freq : null;
    if (frequency !== null && frequency !== undefined && currentIndex === studyWords.indexOf(item)) {
      label.textContent = `\u8003\u8bd5\u9891\u6b21\uff1a${frequency}`;
      label.hidden = false;
    }
  } catch {
    label.hidden = true;
  }
}

function setDictionary(name, persist = false) {
  const useCollins = name === 'collins' && !collinsTab.hidden;
  shanbayDefinition.hidden = useCollins;
  collinsDefinition.hidden = !useCollins;
  shanbayTab.classList.toggle('is-active', !useCollins);
  collinsTab.classList.toggle('is-active', useCollins);
  const shanbaySelected = document.querySelector('[data-android-id$="past_exam_selected"]');
  const collinsSelected = document.querySelector('[data-android-id$="collins_selected"]');
  if (shanbaySelected) shanbaySelected.hidden = useCollins;
  if (collinsSelected) collinsSelected.hidden = !useCollins;
  if (persist) saveDetailDictionaryPreference(useCollins ? 'collins' : 'shanbay');
}

function denominator(selector, fallback) {
  const text = document.querySelector(selector)?.textContent || '';
  const value = Number.parseInt(text.split('/').at(-1), 10);
  return Number.isFinite(value) ? value : fallback;
}

let finishPraiseAnimation = null;

async function playFinishPraise() {
  const container = document.querySelector('#lavPraise');
  if (!container || !window.lottie) return;
  const source = window.matchMedia('(prefers-color-scheme: dark)').matches
    ? '/apk-resources/assets/anim/goodjob_dark.json'
    : '/apk-resources/assets/anim/goodjob_light.json';
  try {
    const response = await fetch(source, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const animationData = await response.json();
    const externalAssetIds = new Set((animationData.assets || [])
      .filter((asset) => asset.e === 0 && !String(asset.p || '').startsWith('data:'))
      .map((asset) => asset.id)
      .filter(Boolean));
    animationData.layers = (animationData.layers || []).filter((layer) => !externalAssetIds.has(layer.refId));
    animationData.assets = (animationData.assets || []).filter((asset) => !externalAssetIds.has(asset.id));
    if (finishPraiseAnimation) finishPraiseAnimation.destroy();
    finishPraiseAnimation = window.lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop: false,
      autoplay: true,
      animationData,
      rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
    });
    container.dataset.animationSource = source;
    container.dataset.removedAssets = [...externalAssetIds].join(',');
    container.classList.add('is-playing');
  } catch (error) {
    container.dataset.animationError = error.message;
  }
}

function showFinish() {
  const reviewTotal = denominator('[data-android-id="com.shanbay.sentence:id/tv_progress_review"]', studyWords.length);
  const newTotal = denominator('[data-android-id="com.shanbay.sentence:id/tv_progress_new"]', 0);
  const hintedIndexes = [...hintedWords];
  const hintedReview = Math.min(hintedIndexes.filter((index) => studyWords[index]?.studySync?.type === 1).length, reviewTotal);
  const hintedNew = Math.min(hintedIndexes.filter((index) => studyWords[index]?.studySync?.type === 0).length, newTotal);
  const usedMinutes = document.querySelector('[data-android-id="com.shanbay.sentence:id/tv_duration"]')?.textContent || '0';

  document.querySelector('#finishUsedTime').textContent = usedMinutes;
  document.querySelector('#finishNewCount').textContent = `今日新词：${newTotal}个`;
  document.querySelector('#finishReviewCount').textContent = `今日复习：${reviewTotal}个`;
  document.querySelector('#finishNewUnknown').textContent = String(hintedNew);
  document.querySelector('#finishReviewUnknown').textContent = String(hintedReview);
  document.querySelector('#finishNewUnknownTip').hidden = hintedNew === 0;
  document.querySelector('#finishReviewUnknownTip').hidden = hintedReview === 0;

  hideDetail();
  if (spellState) spellState.hidden = true;
  if (spellWordState) spellWordState.hidden = true;
  stopCurrentAudio();
  finishState.hidden = false;
  app.classList.add('is-finish');
  finishSummary.scrollTop = 0;
  void playFinishPraise();
}

function spellWordSenseLines(item) {
  const senses = Array.isArray(item?.senses) ? item.senses : [];
  if (!senses.length) return [];
  const ordered = [];
  for (const sense of senses) {
    if (Array.isArray(sense.extExampleIds) && sense.extExampleIds.length) ordered.push(sense);
  }
  ordered.push(...senses);
  const groups = new Map();
  for (const sense of ordered) {
    const pos = String(sense.pos || '');
    if (!groups.has(pos)) groups.set(pos, []);
    groups.get(pos).push(sense.definitionCn || sense.definitionEn || '');
  }
  return [...groups].map(([pos, definitions]) => `${pos} ${definitions.join('?')}`.trim()).filter(Boolean);
}

function setSpellWordHintImages(revealed) {
  const wordHintSource = revealed
    ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_word_spell_tip_light.webp'
    : '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_word_spell_tip_gray.webp';
  const padHintSource = revealed
    ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_spell_word_pad_tip_btn_light.webp'
    : '/apk-resources/res/drawable-xxhdpi/biz_words_study_spell_word_pad_tip_btn_gray.webp';
  const wordImage = spellWordHint?.querySelector('img');
  const padImage = spellWordPadHint?.querySelector('img');
  if (wordImage) wordImage.src = wordHintSource;
  if (padImage) padImage.src = padHintSource;
  spellWordHint?.classList.toggle('is-active', revealed);
  spellWordPadHint?.classList.toggle('is-active', revealed);
}

function updateSpellWordSubmitState() {
  if (!spellWordSubmit || !spellWordInput) return;
  const empty = spellWordInput.value.replace(/\s+/g, '').length === 0;
  const image = spellWordSubmit.querySelector('img');
  if (!spellWordJudged && image) {
    image.src = empty
      ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_word_spell_submit.webp'
      : '/apk-resources/res/drawable-xxhdpi/biz_words_study_selector_word_spell_submit_green.webp';
  }
  spellWordSubmit.classList.toggle('is-empty', empty && !spellWordJudged);
  spellWordPadSubmit?.classList.toggle('is-empty', empty && !spellWordJudged);
  spellWordSubmit.setAttribute('aria-disabled', String(empty && !spellWordJudged));
  spellWordPadSubmit?.setAttribute('aria-disabled', String(empty && !spellWordJudged));
}

function clearSpellWordDiff() {
  if (!spellWordDiff || !spellWordInput) return;
  spellWordDiff.hidden = true;
  spellWordDiff.replaceChildren();
  spellWordInput.classList.remove('is-diff-hidden');
}

function renderSpellWordDiff(expected, actual) {
  if (!spellWordDiff || !spellWordInput) return;
  const steps = window.SpellAnswer?.buildDiff(expected, actual);
  if (!steps?.length) return;
  spellWordDiff.replaceChildren(...steps.map((step) => {
    const span = document.createElement('span');
    span.className = `is-${step.action.toLowerCase()}`;
    span.textContent = step.text;
    return span;
  }));
  spellWordDiff.hidden = false;
  spellWordInput.classList.add('is-diff-hidden');
}

function resetSpellWordInteraction() {
  window.clearTimeout(spellWordAdvanceTimer);
  spellWordHintUsed = false;
  spellWordJudged = false;
  spellWordInput.disabled = false;
  spellWordInput.value = '';
  spellWordInput.classList.remove('is-correct', 'is-wrong');
  clearSpellWordDiff();
  spellWordState.classList.remove('is-correct', 'is-wrong');
  spellWordSenses.hidden = false;
  spellWordReveal.hidden = true;
  spellWordPhoneticCard.hidden = true;
  spellWordPlay.hidden = false;
  setSpellWordHintImages(false);
  updateSpellWordSubmitState();
}

function restoreSpellWordPadPosition() {
  if (spellWordPadPositionLoaded || !spellWordPad) return;
  spellWordPadPositionLoaded = true;
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(SPELL_WORD_PAD_STORAGE_KEY) || 'null'); } catch {}
  if (!stored || !Number.isFinite(stored.x) || !Number.isFinite(stored.y)) return;
  window.requestAnimationFrame(() => {
    const parent = spellWordPad.parentElement;
    if (!parent || !spellWordPad.offsetWidth || !spellWordPad.offsetHeight) return;
    const maxX = Math.max(0, parent.clientWidth - spellWordPad.offsetWidth);
    const maxY = Math.max(0, parent.clientHeight - spellWordPad.offsetHeight);
    const center = spellWordPad.offsetLeft + spellWordPad.offsetWidth / 2;
    const x = maxX > 0 ? Math.min(maxX, Math.max(0, stored.x * maxX)) - center : 0;
    const y = maxY > 0 ? Math.min(maxY, Math.max(0, stored.y * maxY)) - spellWordPad.offsetTop : 0;
    spellWordPad.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  });
}

function renderSpellWordCurrentWord(item) {
  spellCurrentWord = String(item.word || '');
  const lines = spellWordSenseLines(item);
  spellWordSenses.replaceChildren(...lines.map((line) => {
    const row = document.createElement('li');
    row.className = 'spell-word-senses__row';
    row.dataset.androidId = 'com.shanbay.sentence:id/tv_sense';
    row.textContent = line;
    return row;
  }));
  resetSpellWordInteraction();
  spellWordReveal.textContent = spellCurrentWord;
  spellWordPhonetic.textContent = selectedIpa(item);
  app.classList.remove('is-finish', 'is-detail');
  app.classList.add('is-spell');
  finishState.hidden = true;
  detailState.hidden = true;
  hintState.hidden = true;
  promptRead.hidden = true;
  spellState.hidden = true;
  spellWordState.hidden = false;
  app.dataset.studyState = 'spell-word';
  restoreSpellWordPadPosition();
  window.setTimeout(() => spellWordInput.focus({ preventScroll: true }), 0);
}

function revealSpellWordHint(force) {
  if (spellWordJudged) return;
  const show = typeof force === 'boolean' ? force : spellWordReveal.hidden;
  if (show) {
    spellWordHintUsed = true;
    markHinted();
    spellWordReveal.hidden = false;
    spellWordSenses.hidden = true;
  } else {
    spellWordReveal.hidden = true;
    spellWordSenses.hidden = false;
  }
  setSpellWordHintImages(show);
}

async function playSpellWordAudio() {
  if (!wordAudioUrl) {
    return;
  }
  const audio = new Audio(wordAudioUrl);
  const restore = () => {
    spellWordPlay.hidden = false;
    spellWordPhoneticCard.hidden = true;
  };
  spellWordPlay.hidden = true;
  spellWordPhoneticCard.hidden = !spellWordPhonetic.textContent;
  audio.addEventListener('ended', restore, { once: true });
  audio.addEventListener('error', restore, { once: true });
  try {
    await audio.play();
  } catch {
    restore();
  }
}

function submitSpellWordAnswer() {
  if (spellWordJudged) return;
  const input = spellWordInput.value.replace(/\s+/g, '');
  if (!input) {
    revealSpellWordHint(true);
    spellWordInput.focus({ preventScroll: true });
    return;
  }
  const correct = window.SpellAnswer?.isAnswerCorrect(input, spellCurrentWord)
    || normalizeSpellAnswer(input) === normalizeSpellAnswer(spellCurrentWord);
  if (!correct) {
    spellWordHintUsed = true;
    markHinted();
    revealSpellWordHint(true);
    renderSpellWordDiff(spellCurrentWord, input);
    spellWordInput.classList.remove('is-wrong');
    void spellWordInput.offsetWidth;
    spellWordInput.classList.add('is-wrong');
    spellWordState.classList.add('is-wrong');
    return;
  }
  spellWordJudged = true;
  spellWordInput.disabled = true;
  if (input.toLowerCase() !== spellCurrentWord.toLowerCase()) spellWordInput.value = spellCurrentWord;
  clearSpellWordDiff();
  spellWordInput.classList.add('is-correct');
  spellWordState.classList.add('is-correct');
  const submitImage = spellWordSubmit.querySelector('img');
  const padSubmitImage = spellWordPadSubmit?.querySelector('img');
  if (submitImage) submitImage.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_word_spell_submit_right.webp';
  if (padSubmitImage) padSubmitImage.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_word_spell_submit_right.webp';
  recordStudyResult(spellWordHintUsed ? 'unknown' : 'known');
  window.clearTimeout(spellWordAdvanceTimer);
  spellWordAdvanceTimer = window.setTimeout(advanceWord, 500);
}

function deleteSpellWordCharacter() {
  if (spellWordJudged) return;
  const start = spellWordInput.selectionStart ?? spellWordInput.value.length;
  const end = spellWordInput.selectionEnd ?? start;
  if (start === end && start > 0) spellWordInput.setRangeText('', start - 1, start, 'end');
  else spellWordInput.setRangeText('', start, end, 'end');
  spellWordInput.dispatchEvent(new Event('input', { bubbles: true }));
}

function clearSpellWordInput() {
  if (spellWordJudged) return;
  spellWordInput.value = '';
  spellWordInput.dispatchEvent(new Event('input', { bubbles: true }));
  spellWordInput.focus({ preventScroll: true });
}

function bindSpellWordPadDrag() {
  if (!spellWordPad || !spellWordPadHandle) return;
  let drag = null;
  spellWordPadHandle.addEventListener('pointerdown', (event) => {
    if (!spellWordPad.offsetWidth) return;
    const parent = spellWordPad.parentElement;
    const maxX = Math.max(0, parent.clientWidth - spellWordPad.offsetWidth);
    const maxY = Math.max(0, parent.clientHeight - spellWordPad.offsetHeight);
    const match = /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(spellWordPad.style.transform);
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTx: match ? Number(match[1]) : 0,
      startTy: match ? Number(match[2]) : 0,
      minX: -(spellWordPad.offsetLeft + spellWordPad.offsetWidth / 2),
      maxX: maxX - (spellWordPad.offsetLeft + spellWordPad.offsetWidth / 2),
      minY: -spellWordPad.offsetTop,
      maxY: maxY - spellWordPad.offsetTop,
      parent,
    };
    spellWordPadHandle.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  spellWordPadHandle.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const x = clamp(drag.startTx + event.clientX - drag.startX, drag.minX, drag.maxX);
    const y = clamp(drag.startTy + event.clientY - drag.startY, drag.minY, drag.maxY);
    spellWordPad.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    event.preventDefault();
  });
  const finish = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const match = /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(spellWordPad.style.transform);
    const x = match ? Number(match[1]) : 0;
    const y = match ? Number(match[2]) : 0;
    const maxX = Math.max(0, drag.parent.clientWidth - spellWordPad.offsetWidth);
    const maxY = Math.max(0, drag.parent.clientHeight - spellWordPad.offsetHeight);
    const center = spellWordPad.offsetLeft + spellWordPad.offsetWidth / 2 + x;
    const top = spellWordPad.offsetTop + y;
    try {
      localStorage.setItem(SPELL_WORD_PAD_STORAGE_KEY, JSON.stringify({
        x: maxX > 0 ? Math.min(1, Math.max(0, center / maxX)) : 0.5,
        y: maxY > 0 ? Math.min(1, Math.max(0, top / maxY)) : 0,
      }));
    } catch {}
    drag = null;
  };
  spellWordPadHandle.addEventListener('pointerup', finish);
  spellWordPadHandle.addEventListener('pointercancel', finish);
}

function normalizeSpellAnswer(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function maskedSpellAnswer(word) {
  const chars = Array.from(String(word || ''));
  return chars.map((char, index) => index === 0 ? char : '_').join('');
}

function spellExampleText(item) {
  const raw = String(item.example?.contentEn || '');
  const blanked = raw.replace(/<vocab[^>]*>.*?<\/vocab>/gi, '______');
  if (blanked !== raw || !item.word) return stripVocabMarkup(blanked);
  return stripVocabMarkup(raw).replace(new RegExp(item.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '______');
}

function resetSpellInteraction() {
  spellJudged = false;
  spellHintLevel = 0;
  spellInput.disabled = false;
  spellInput.value = '';
  spellError.hidden = true;
  if (spellSpaceTip) spellSpaceTip.hidden = false;
  spellHint1.hidden = true;
  spellPhoneticCard.hidden = true;
  spellHint2.hidden = true;
  spellHint3.hidden = true;
  spellResult.hidden = true;
  spellResult.classList.remove('is-wrong');
  spellHint.disabled = false;
  spellSubmit.disabled = false;
  spellHint.hidden = false;
  spellSubmit.hidden = false;
  spellHint.querySelector('span').textContent = '\u63d0\u793a';
  spellSubmit.querySelector('span').textContent = '\u63d0\u4ea4';
  spellState.classList.remove('is-correct', 'is-wrong');
}

function renderSpellCurrentWord(item) {
  if (studySettings.spellMode === 'word') {
    renderSpellWordCurrentWord(item);
    return;
  }
  const sense = item.senses?.[0] || {};
  spellCurrentWord = String(item.word || '');
  resetSpellInteraction();
  spellDefinition.textContent = [sense.pos, sense.definitionCn || sense.definitionEn || ''].filter(Boolean).join(' ');
  spellPhonetic.textContent = selectedIpa(item);
  spellTextContent.textContent = spellExampleText(item);
  spellTextTranslation.textContent = item.example?.contentCn || '';
  spellCorrectAnswer.textContent = spellCurrentWord;
  spellYourAnswer.textContent = '';
  spellHint2Word.textContent = maskedSpellAnswer(spellCurrentWord);
  app.classList.remove('is-finish', 'is-detail');
  app.classList.add('is-spell');
  finishState.hidden = true;
  detailState.hidden = true;
  hintState.hidden = true;
  promptRead.hidden = true;
  spellState.hidden = false;
  app.dataset.studyState = 'spell-example';
  spellWordState.hidden = true;
  window.setTimeout(() => spellInput.focus({ preventScroll: true }), 0);
}

function revealSpellHint() {
  if (spellJudged || !spellCurrentWord) return;
  spellHintLevel = Math.min(3, spellHintLevel + 1);
  markHinted();
  if (spellHintLevel === 1) {
    spellHint1.hidden = false;
    spellPhoneticCard.hidden = !spellPhonetic.textContent;
    void playUrl(wordAudioUrl, '\u5355\u8bcd');
  } else if (spellHintLevel === 2) {
    spellHint2.hidden = false;
    spellHint2Word.textContent = maskedSpellAnswer(spellCurrentWord);
  } else {
    spellHint3.hidden = false;
    spellHint.querySelector('span').textContent = '\u67e5\u770b';
    spellHint.disabled = true;
  }
}

function submitSpellAnswer() {
  if (!spellCurrentWord) return;
  if (spellJudged) {
    advanceWord();
    return;
  }
  const input = spellInput.value.trim();
  if (!input) {
    spellInput.focus();
    return;
  }
  const correct = window.SpellAnswer?.isAnswerCorrect(input, spellCurrentWord)
    || normalizeSpellAnswer(input) === normalizeSpellAnswer(spellCurrentWord);
  if (correct && input.toLowerCase() !== spellCurrentWord.toLowerCase()) spellInput.value = spellCurrentWord;
  const outcome = correct && spellHintLevel === 0 ? 'known' : 'unknown';
  if (outcome === 'unknown') markHinted();
  recordStudyResult(outcome);
  spellJudged = true;
  spellInput.disabled = true;
  spellHint.disabled = true;
  spellHint.hidden = true;
  spellSubmit.hidden = true;
  spellYourAnswer.textContent = input;
  spellHint3.hidden = correct;
  if (spellSpaceTip) spellSpaceTip.hidden = true;
  spellError.hidden = correct;
  spellResult.hidden = false;
  spellResult.classList.toggle('is-wrong', !correct);
  spellState.classList.toggle('is-correct', correct);
  spellState.classList.toggle('is-wrong', !correct);
  spellResultTitle.textContent = correct ? '\u56de\u7b54\u6b63\u786e' : '\u56de\u7b54\u9519\u8bef';
  spellResultAnswer.textContent = correct ? `\u6b63\u786e\u7b54\u6848\uff1a${spellCurrentWord}` : '';
  spellContinue.textContent = '\u7ee7\u7eed';
}

spellInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    submitSpellAnswer();
  }
});
spellHint?.addEventListener('click', revealSpellHint);
spellSubmit?.addEventListener('click', submitSpellAnswer);
spellContinue?.addEventListener('click', () => advanceWord());
document.querySelector('#spellAudio')?.addEventListener('click', () => void playUrl(wordAudioUrl, '\u5355\u8bcd'));
document.querySelectorAll('[data-android-id$="hint2_iv_audio"], [data-android-id$="hint3_iv_audio"]').forEach((button) => {
  button.addEventListener('click', () => void playUrl(wordAudioUrl, '\u5355\u8bcd'));
});

spellWordInput?.addEventListener('input', () => {
  if (!spellWordJudged) {
    clearSpellWordDiff();
    spellWordInput.classList.remove('is-wrong');
    spellWordState.classList.remove('is-wrong');
  }
  updateSpellWordSubmitState();
});
spellWordInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    submitSpellWordAnswer();
  }
});
spellWordHint?.addEventListener('click', () => revealSpellWordHint());
spellWordPlay?.addEventListener('click', () => void playSpellWordAudio());
spellWordSubmit?.addEventListener('click', submitSpellWordAnswer);
spellWordPadHint?.addEventListener('click', () => revealSpellWordHint());
spellWordPadSubmit?.addEventListener('click', submitSpellWordAnswer);
let spellWordDeleteLongPressed = false;
let spellWordDeleteHoldTimer = 0;
spellWordPadDelete?.addEventListener('pointerdown', () => {
  spellWordDeleteLongPressed = false;
  window.clearTimeout(spellWordDeleteHoldTimer);
  spellWordDeleteHoldTimer = window.setTimeout(() => {
    spellWordDeleteLongPressed = true;
    clearSpellWordInput();
  }, 550);
});
for (const eventName of ['pointerup', 'pointercancel', 'pointerleave']) {
  spellWordPadDelete?.addEventListener(eventName, () => window.clearTimeout(spellWordDeleteHoldTimer));
}
spellWordPadDelete?.addEventListener('click', () => {
  if (spellWordDeleteLongPressed) {
    spellWordDeleteLongPressed = false;
    return;
  }
  deleteSpellWordCharacter();
});
bindSpellWordPadDrag();


const wordLookupDialog = document.querySelector('#wordLookupDialog');
const wordLookupBackdrop = document.querySelector('#wordLookupBackdrop');
const wordLookupToggle = document.querySelector('#wordLookupToggle');
const wordLookupWindow = document.querySelector('#wordLookupWindow');
const wordLookupLoading = document.querySelector('#wordLookupLoading');
const wordLookupFailure = document.querySelector('#wordLookupFailure');
const wordLookupRetry = document.querySelector('#wordLookupRetry');
const wordLookupScroll = document.querySelector('#wordLookupDialog [data-android-id="com.shanbay.sentence:id/container_content"]');
const wordLookupWord = document.querySelector('#wordLookupDialog [data-android-id="com.shanbay.sentence:id/content"]');
const wordLookupPron = document.querySelector('#wordLookupDialog [data-android-id="com.shanbay.sentence:id/pron"]');
const wordLookupAudio = document.querySelector('#wordLookupAudio');
const wordLookupLabels = document.querySelector('#wordLookupDialog [data-android-id="com.shanbay.sentence:id/container_word_labels"]');
const wordLookupDefinitions = document.querySelector('#wordLookupDefinitions');
const wordLookupCollinsDefinitions = document.querySelector('#wordLookupCollinsDefinitions');
const wordLookupExamples = document.querySelector('#wordLookupExamples');
const wordLookupExampleList = document.querySelector('#wordLookupExampleList');
const wordLookupMissing = document.querySelector('#wordLookupCollinsMissing');
const wordLookupDisabled = document.querySelector('#wordLookupCollinsDisabled');
const wordLookupMore = document.querySelector('#wordLookupCollinsMore');
const wordLookupMoreText = document.querySelector('#wordLookupCollinsMore [data-android-id$="collins_def_more_text"]');
const wordLookupMoreIcon = document.querySelector('#wordLookupCollinsMore [data-android-id$="collins_def_more"]');
const wordLookupStarIcon = document.querySelector('#wordLookupStar img');
const wordLookupAddWrapper = document.querySelector('#wordLookupAddWrapper');
const wordLookupAdd = document.querySelector('#wordLookupAdd');
const wordLookupRemove = document.querySelector('#wordLookupRemove');
const wordLookupForget = document.querySelector('#wordLookupForget');
const wordLookupReview = document.querySelector('#wordLookupReview');
const wordLookupRelearnWrapper = document.querySelector('#wordLookupRelearnWrapper');
const wordLookupRelearn = document.querySelector('#wordLookupRelearn');
const wordLookupRelearned = document.querySelector('#wordLookupRelearned');
const wordLookupAdded = document.querySelector('#wordLookupAdded');
const wordLookupError = document.querySelector('#wordLookupError');
const wordLookupShanbayTab = document.querySelector('#wordLookupDialog [data-android-id="com.shanbay.sentence:id/tv_past_exam"]');
const wordLookupCollinsTab = document.querySelector('#wordLookupDialog [data-android-id="com.shanbay.sentence:id/tv_collins"]');
let wordLookupSeq = 0;
let wordLookupSelectedToken = null;
let wordLookupItem = null;
let wordLookupAudioUrl = '';
let wordLookupCollectionBusy = false;
let wordLookupCurrentWord = '';
let wordLookupExpanded = false;
let wordLookupCollinsExpanded = false;

function closeWordLookup() {
  wordLookupDialog.hidden = true;
  wordLookupSelectedToken?.classList.remove('is-selected');
  wordLookupSelectedToken = null;
  wordLookupItem = null;
  wordLookupAudioUrl = '';
  wordLookupSeq += 1;
  wordLookupCurrentWord = '';
  wordLookupExpanded = false;
  wordLookupWindow?.classList.remove('is-expanded');
  wordLookupToggle?.setAttribute('aria-expanded', 'false');
  wordLookupToggle?.setAttribute('aria-label', '\u5c55\u5f00');
}

function setWordLookupLoading(loading) {
  wordLookupLoading.hidden = !loading;
  wordLookupFailure.hidden = true;
  wordLookupScroll.hidden = loading;
}

function toggleWordLookupExpanded() {
  wordLookupExpanded = !wordLookupExpanded;
  wordLookupWindow?.classList.toggle('is-expanded', wordLookupExpanded);
  wordLookupToggle?.setAttribute('aria-expanded', String(wordLookupExpanded));
  wordLookupToggle?.setAttribute('aria-label', wordLookupExpanded ? '\u6536\u8d77' : '\u5c55\u5f00');
}

function renderWordLookupLabels(labels = []) {
  wordLookupLabels.replaceChildren(...(labels || []).map((value) => {
    const index = Number(value) - 1;
    const label = SEARCH_LABEL_NAMES[index] || '';
    return label ? element('span', '', label) : null;
  }).filter(Boolean));
  wordLookupLabels.hidden = !wordLookupLabels.childNodes.length;
}

function renderWordLookupDefinitions(senses = []) {
  const grouped = new Map();
  senses.forEach((sense) => {
    const pos = sense.pos || '';
    if (!grouped.has(pos)) grouped.set(pos, []);
    grouped.get(pos).push(sense.definition_cn || sense.definitionCn || sense.definition_en || sense.definitionEn || '');
  });
  wordLookupDefinitions.replaceChildren(...[...grouped.entries()].map(([pos, definitions]) => {
    const row = element('div', 'ws-definition-row');
    row.dataset.androidId = 'com.shanbay.sentence:id/ll_root';
    const part = androidElement('span', 'tv_part', 'ws-definition-row__part', pos);
    const body = element('div', 'ws-definition-row__body');
    body.append(androidElement('span', 'split_line', 'ws-definition-row__split'));
    body.append(androidElement('span', 'definition_content_cn', 'ws-definition-row__definition', stripVocabMarkup(definitions.filter(Boolean).join('\uFF1B'))));
    row.append(part, body);
    return row;
  }));
}

function wordLookupPrefersCnDefinition() {
  try { return localStorage.getItem('key_words_ws_prefer_cn_definition') === 'true'; } catch { return false; }
}
function wordLookupCollinsRow(payload) {
  return Array.isArray(payload) ? payload[0] : (payload?.objects?.[0] || payload);
}

function wordLookupCollinsDefinitionList(payload) {
  const row = wordLookupCollinsRow(payload);
  return row?.definitions?.en_v2 || row?.definitions?.en || [];
}


function setWordLookupDictionary(dictionary, persist = true) {
  const collins = dictionary === 'collins';
  wordLookupDefinitions.hidden = collins;
  wordLookupCollinsDefinitions.hidden = !collins;
  wordLookupShanbayTab?.classList.toggle('is-selected', !collins);
  wordLookupCollinsTab?.classList.toggle('is-selected', collins);
  const shanbayMark = wordLookupShanbayTab?.parentElement?.querySelector('[data-android-id$="past_exam_selected"]');
  const collinsMark = wordLookupCollinsTab?.parentElement?.querySelector('[data-android-id$="collins_selected"]');
  if (shanbayMark) shanbayMark.hidden = collins;
  if (collinsMark) collinsMark.hidden = !collins;
  const collinsDisabled = false;
  const collinsDefinitions = wordLookupCollinsDefinitionList(wordLookupItem?.collins);
  const hasCollins = collinsDefinitions.length > 0;
  wordLookupMissing.hidden = !collins || hasCollins || collinsDisabled;
  if (collins && !hasCollins) wordLookupCollinsDefinitions.hidden = true;
  wordLookupDisabled.hidden = !collinsDisabled;
  wordLookupMore.hidden = !collins || !hasCollins || collinsDefinitions.length <= 1;
  if (persist) {
    try { localStorage.setItem('key_words_ws_prefer_cn_definition', String(!collins)); } catch {}
  }
}

function renderWordLookupCollins(payload) {
  const container = wordLookupCollinsDefinitions;
  container.replaceChildren();
  wordLookupCollinsExpanded = false;
  if (wordLookupMoreText) wordLookupMoreText.textContent = '\u5c55\u5f00';
  const row = wordLookupCollinsRow(payload);
  if (!row) return;
  const definitions = wordLookupCollinsDefinitionList(payload);
  const chinese = row.definitions?.cn || [];
  definitions.forEach((definition, index) => {
    const translated = chinese[index] || {};
    const definitionRow = element('div', 'ws-definition-row ws-definition-row--collins');
    definitionRow.dataset.androidId = 'com.shanbay.sentence:id/ll_root';
    definitionRow.hidden = !wordLookupCollinsExpanded && index > 0;
    const pos = androidElement('span', 'tv_part', 'ws-definition-row__part', definition.pos || translated.pos || '');
    const body = element('div', 'ws-definition-row__body');
    body.append(androidElement('span', 'split_line', 'ws-definition-row__split'));
    body.append(androidElement('span', 'definition_content', 'ws-definition-row__definition', stripVocabMarkup(definition.def || '')));
    if (translated.def) body.append(androidElement('span', 'definition_content_cn', 'ws-definition-row__translation', translated.def));
    definitionRow.append(pos, body);
    container.append(definitionRow);
  });
}

function renderWordLookupExamples(examples = []) {
  wordLookupExamples.hidden = examples.length === 0;
  wordLookupExampleList.replaceChildren(...examples.map((example) => {
    const box = element('div', 'ws-example-panel__example');
    const en = element('p', 'ws-example-panel__example-en');
    en.innerHTML = renderVocabMarkup(example.content_en || example.contentEn || '');
    const cn = androidElement('p', 'tv_example_cn', 'ws-example-panel__example-cn', example.content_cn || example.contentCn || '');
    box.append(en, cn);
    return box;
  }));
}

async function loadWordLookupCollection(vocabularyId, seq) {
  wordLookupAdd.disabled = true;
  if (!vocabularyId) return;
  try {
    const payload = await apiJSON(`wordscollection/words_check?vocab_ids=${encodeURIComponent(vocabularyId)}`, {}, 10000);
    if (seq !== wordLookupSeq) return;
    const row = (payload?.objects || []).find((entry) => entry.vocab_id === vocabularyId) || payload?.objects?.[0];
    const exists = Boolean(row?.exists);
    collectionStates.set(vocabularyId, exists);
    wordLookupAddWrapper.hidden = exists;
    wordLookupAdd.hidden = false;
    wordLookupAdded.hidden = !exists;
    if (wordLookupStarIcon instanceof HTMLImageElement) wordLookupStarIcon.src = exists ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_note_icon_star_light_v2.webp' : '/apk-resources/res/drawable-xxhdpi/biz_words_study_note_icon_star_dark_v2.webp';
  } catch {
    if (seq !== wordLookupSeq) return;
    wordLookupAddWrapper.hidden = false;
    wordLookupAdd.hidden = false;
    wordLookupAdded.hidden = true;
  } finally {
    if (seq === wordLookupSeq) wordLookupAdd.disabled = false;
  }
}

async function openWordLookup(word, token) {
  const normalized = String(word || '').replace(/^[^A-Za-z]+|[^A-Za-z'\u2019\-]+$/g, '');
  if (!normalized) return;
  const seq = ++wordLookupSeq;
  wordLookupSelectedToken?.classList.remove('is-selected');
  wordLookupSelectedToken = token || null;
  wordLookupSelectedToken?.classList.add('is-selected');
  wordLookupDialog.hidden = false;
  setWordLookupLoading(true);
  wordLookupWord.textContent = normalized;
  wordLookupPron.textContent = '';
  wordLookupAudioUrl = '';
  wordLookupCurrentWord = normalized;
  wordLookupExpanded = false;
  wordLookupWindow?.classList.remove('is-expanded');
  wordLookupToggle?.setAttribute('aria-expanded', 'false');
  wordLookupToggle?.setAttribute('aria-label', '\u5c55\u5f00');
  wordLookupFailure.hidden = true;
  wordLookupError.hidden = true;
  wordLookupMissing.hidden = true;
  wordLookupDisabled.hidden = true;
  wordLookupMore.hidden = true;
  wordLookupRelearnWrapper.hidden = true;
  wordLookupRelearned.hidden = true;
  wordLookupReview.hidden = true;
  wordLookupLabels.replaceChildren();
  wordLookupLabels.hidden = true;
  wordLookupDefinitions.replaceChildren();
  wordLookupCollinsDefinitions.replaceChildren();
  wordLookupExamples.hidden = true;
  wordLookupExampleList.replaceChildren();
  wordLookupAddWrapper.hidden = false;
  wordLookupAdd.hidden = false;
  wordLookupAdded.hidden = true;
  wordLookupItem = null;

  const exactStudyItem = studyWords.find((entry) => String(entry.word || '').toLowerCase() === normalized.toLowerCase());
  let localResult = exactStudyItem ? { vocabularyId: exactStudyItem.vocabId, word: exactStudyItem.word, senses: localSearchSenses(exactStudyItem) } : null;
  let vocab = null;
  let senseObject = null;
  let exampleRows = exactStudyItem?.examples || [];
  try {
    const searchResponse = await fetch(`/local-search?q=${encodeURIComponent(normalized)}`, { cache: 'no-store' });
    if (searchResponse.ok) {
      const searchPayload = await searchResponse.json();
      const rows = searchPayload.results || [];
      localResult = rows.find((entry) => String(entry.word || '').toLowerCase() === normalized.toLowerCase()) || rows[0] || localResult;
    }
  } catch {}
  if (seq !== wordLookupSeq || wordLookupDialog.hidden) return;
  const vocabularyId = localResult?.vocabularyId || '';
  wordLookupItem = { ...(localResult || {}), vocabularyId, word: normalized };
  if (vocabularyId) {
    try {
      const [vocabPayload, sensesPayload] = await Promise.all([
        apiJSON(`abc/words/vocabularies?vocabulary_ids=${encodeURIComponent(vocabularyId)}&aggs=syllable`),
        apiJSON(`wordsapp/vocab/vocab_senses?dict_id=eeyvu&vocab_ids=${encodeURIComponent(vocabularyId)}&use_cdn=redirect`),
      ]);
      vocab = vocabPayload?.objects?.[0] || null;
      senseObject = sensesPayload?.objects?.[0] || null;
    } catch {}
    try {
      const examplePayload = await apiJSON(`wordsapp/vocab/ext_examples?dict_id=eeyvu&with_ext_example_count_desc=true&with_highlights=true&vocab_ids=${encodeURIComponent(vocabularyId)}`);
      if (!exampleRows.length) exampleRows = examplePayload?.objects?.[0]?.examples || [];
    } catch {}
    try {
      const collinsPayload = await apiJSON(`abc/applets/collins/batch/vocabulary_senses?ids=${encodeURIComponent(vocabularyId)}&use_cdn=true`);
      wordLookupItem.collins = collinsPayload;
    } catch {}
  }
  if (seq !== wordLookupSeq || wordLookupDialog.hidden) return;
  const senses = senseObject?.senses || localResult?.senses || [];
  wordLookupPron.textContent = vocab?.sound?.ipa_us || vocab?.sound?.ipa_uk ? formatIpa(vocab.sound.ipa_us || vocab.sound.ipa_uk) : '';
  wordLookupAudioUrl = vocab?.sound?.audio_us_urls?.[0] || vocab?.sound?.audio_uk_urls?.[0] || exactStudyItem?.wordAudioUs || exactStudyItem?.wordAudioUk || '';
  renderWordLookupLabels(senseObject?.labels || []);
  const initialDictionary = wordLookupCollinsDefinitionList(wordLookupItem?.collins).length && !wordLookupPrefersCnDefinition() ? 'collins' : 'shanbay';
  setWordLookupDictionary(initialDictionary, false);
  renderWordLookupDefinitions(senses.map((sense) => ({
    ...sense,
    definition_cn: sense.definition_cn || sense.definitionCn || sense.definition || '',
  })));
  renderWordLookupCollins(wordLookupItem?.collins || exactStudyItem?.collins || null);
  renderWordLookupExamples(exampleRows);
  setWordLookupLoading(false);
  if (!senses.length && !exampleRows.length) wordLookupError.hidden = false;
  void loadWordLookupCollection(vocabularyId, seq);
}

async function forgetWordLookup() {
  const vocabularyId = wordLookupItem?.vocabularyId;
  if (!vocabularyId || wordLookupCollectionBusy) return;
  wordLookupCollectionBusy = true;
  try {
    await apiJSON('wordscollection/words/reset', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ vocabIds: [vocabularyId] }),
    }, 10000);
    wordLookupAdded.hidden = true;
    wordLookupAddWrapper.hidden = true;
    wordLookupReview.hidden = false;
  } catch (error) {
    void 0;
  } finally {
    wordLookupCollectionBusy = false;
  }
}

async function toggleWordLookupCollection() {
  const vocabularyId = wordLookupItem?.vocabularyId;
  if (!vocabularyId || wordLookupCollectionBusy) return;
  wordLookupCollectionBusy = true;
  wordLookupAdd.disabled = true;
  try {
    const isCollected = collectionStates.get(vocabularyId) === true;
    if (isCollected) {
      await apiJSON('wordscollection/words?book_type=0', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ vocab_ids: [vocabularyId] }),
      }, 10000);
    } else {
      await apiJSON('wordscollection/words?book_type=0', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ business_id: COLLECTION_BUSINESS_ID, vocab_id: vocabularyId }),
      }, 10000);
    }
    collectionStates.set(vocabularyId, !isCollected);
    wordLookupAddWrapper.hidden = !isCollected;
    wordLookupAdded.hidden = isCollected;
  } catch (error) {
    void 0;
  } finally {
    wordLookupCollectionBusy = false;
    wordLookupAdd.disabled = false;
  }
}

wordLookupToggle?.addEventListener('click', (event) => {
  event.stopPropagation();
  toggleWordLookupExpanded();
});
wordLookupBackdrop?.addEventListener('click', closeWordLookup);
wordLookupRetry?.addEventListener('click', () => {
  if (wordLookupCurrentWord) void openWordLookup(wordLookupCurrentWord, wordLookupSelectedToken);
});
wordLookupAudio?.addEventListener('click', () => {
  if (wordLookupAudioUrl) void playUrl(wordLookupAudioUrl, '\u5355\u8bcd');
});
wordLookupShanbayTab?.addEventListener('click', () => setWordLookupDictionary('shanbay'));
wordLookupCollinsTab?.addEventListener('click', () => setWordLookupDictionary('collins'));
wordLookupAddWrapper?.addEventListener('click', (event) => { event.stopPropagation(); void toggleWordLookupCollection(); });
wordLookupRemove?.addEventListener('click', (event) => { event.stopPropagation(); void toggleWordLookupCollection(); });
wordLookupForget?.addEventListener('click', (event) => {
  event.stopPropagation();
  void forgetWordLookup();
});
wordLookupMore?.addEventListener('click', (event) => {
  event.stopPropagation();
  wordLookupCollinsExpanded = !wordLookupCollinsExpanded;
  wordLookupCollinsDefinitions.querySelectorAll('[data-android-id$="ll_root"]').forEach((row, index) => {
    if (row instanceof HTMLElement) row.hidden = !wordLookupCollinsExpanded && index > 0;
  });
  if (wordLookupMoreText) wordLookupMoreText.textContent = wordLookupCollinsExpanded ? '\u6536\u8d77' : '\u5c55\u5f00';
  if (wordLookupMoreIcon instanceof HTMLImageElement) wordLookupMoreIcon.src = wordLookupCollinsExpanded ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_arrow_up_v2.webp' : '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_arrow_indicator_v2.webp';
});


function renderCurrentWord() {
  const item = studyWords[currentIndex];
  if (finishPraiseAnimation) {
    finishPraiseAnimation.destroy();
    finishPraiseAnimation = null;
  }
  if (!item) return;
  setStudyUndoVisible(false);
  app.classList.remove('has-collected-word');
  examExpanded = false;
  const sense = item.senses?.[0] || {};
  const roots = item.roots || [];
  const notes = item.notes || [];

  finishState.hidden = true;
  app.classList.remove('is-finish');
  setText('.word', item.word);
  setText('.detail-word-row h1', item.word);
  setText('.audio-row > span', selectedIpa(item));
  setText('#detailState [data-android-id$="tv_ipa"]', selectedIpa(item));
  const hintWord = (item.wordTree || []).find((word) => (
    word.word && word.word.toLowerCase() !== String(item.word || '').toLowerCase()
  ));
  const hintAffix = document.querySelector('#hintAffix');
  hintAffix.hidden = !hintWord?.word;
  document.querySelector('#hintAffixWord').textContent = hintWord?.word || '';
  const hintExample = document.querySelector('#hintExample');
  const hintExampleText = stripVocabMarkup(item.example?.contentEn);
  hintExample.hidden = !hintExampleText;
  document.querySelector('#hintExampleEn').textContent = hintExampleText;
  const rootNotes = [...new Set(roots.map((root) => String(root.note || '').trim()).filter(Boolean))];
  document.querySelector('.etymon-sentence').textContent = rootNotes.join(' ') || item.rootDefinition || sense.definitionCn || '';

  renderSenses(item);
  renderExamples(item);
  renderRoots(item);
  renderDerivedWords(item);
  renderNotes(item);
  renderMnemonics(item);
  renderPhrases(item);
  renderCollins(item);
  renderExam(item);
  loadFrequency(item);
  void loadCollectionState(item);
  updateStudyProgress();

  renderSynonyms(item);
  const defaultDictionary = collinsCurrentHasData && detailDictionaryPreference() === 'detail_collins' ? 'collins' : 'shanbay';
  setDictionary(defaultDictionary);

  const localAudio = audioManifest.get(item.vocabId) || {};
  wordLocalAudioUrl = localAudio.wordAudio || '';
  exampleLocalAudioUrl = localAudio.exampleAudio || '';
  wordAudioUs = item.wordAudioUs || '';
  wordAudioUk = item.wordAudioUk || '';
  exampleAudioUs = item.example?.audioUs || '';
  exampleAudioUk = item.example?.audioUk || '';
  refreshSelectedAudioUrls();
  if (studySettings.studyMode === 'spell') {
    renderSpellCurrentWord(item);
  } else {
    app.classList.remove('is-spell');
    if (spellState) spellState.hidden = true;
    if (spellWordState) spellWordState.hidden = true;
    resetPromptState();
    if (!app.classList.contains('is-detail') && !app.classList.contains('is-finish')) {
      playPromptAutoAudio();
    }
  }
}

async function loadAudioManifest() {
  try {
    const response = await fetch('/audio-cache/audio-manifest.json', { cache: 'no-store' });
    if (!response.ok) return;
    const items = await response.json();
    audioManifest = new Map(items.map((item) => [item.vocabId, item]));
  } catch {}
}

function chunked(items, size = 10) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) chunks.push(items.slice(index, index + size));
  return chunks;
}

async function batchedJSON(path, ids, extra = {}, idParam = 'vocabulary_ids', timeoutMs = 15000) {
  const results = [];
  for (const batch of chunked(ids)) {
    const params = new URLSearchParams({ ...extra, [idParam]: batch.join(',') });
    const payload = await apiJSON(`${path}?${params}`, {}, timeoutMs);
    results.push(...(Array.isArray(payload) ? payload : (payload?.objects || [])));
  }
  return results;
}

async function baydnJSON(path, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`/baydn-api/${path}`, { cache: 'no-store', signal: controller.signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.msg || data.message || `HTTP ${response.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function firstUrl(value) {
  return (value || [])[0] || '';
}

function mapSense(sense) {
  const sound = sense?.sound || {};
  return {
    id: sense?.id || '',
    dictionaryId: sense?.dictionary_id || '',
    vocabularyId: sense?.vocabulary_id || '',
    pos: sense?.pos || '',
    definitionCn: sense?.definition_cn || '',
    definitionEn: sense?.definition_en_v2 || sense?.definition_en || '',
    extExampleIds: sense?.ext_example_ids || [],
    sound: {
      audioDefCnUrl: sound.audio_def_cn_url || '',
      audioUsUrls: sound.audio_us_urls || [],
      audioUkUrls: sound.audio_uk_urls || [],
    },
  };
}

function mapBaseWord(item) {
  const sound = item?.sound || {};
  return {
    vocabId: item?.vocabulary_id || item?.id || '',
    dictionaryId: item?.senses?.[0]?.dictionary_id || '',
    word: item?.word || item?.content || '',
    ipaUs: sound.ipa_us || '',
    ipaUk: sound.ipa_uk || '',
    wordAudioUs: firstUrl(sound.audio_us_urls),
    wordAudioUk: firstUrl(sound.audio_uk_urls),
    senses: (item?.senses || []).map(mapSense),
  };
}

function mapExample(item) {
  const example = item?.examples?.[0] || {};
  return {
    contentEn: example.content_en_v2 || example.content_en || '',
    contentCn: example.content_cn || '',
    audioUs: firstUrl(example.audio_us_urls),
    audioUk: firstUrl(example.audio_uk_urls),
  };
}

function mapPastExam(item) {
  return (item?.examples || []).map((example) => ({
    contentEn: example.content_en_v2 || example.content_en || '',
    contentCn: example.content_cn || '',
    sourceName: example.source_name || '',
    year: example.year || '',
    sensePos: example.pos || '',
    senseCn: example.sense_cn || '',
    senseFrequency: Number(example.sense_frequency) || 0,
    audioUs: firstUrl(example.audios?.us?.urls),
    audioUk: firstUrl(example.audios?.uk?.urls),
  }));
}

function mapExamFrequency(item) {
  return item && typeof item === 'object' ? item : {};
}

function mapRoots(item) {
  return {
    roots: (item?.single_roots || []).map((root) => {
      const meaningCn = String(root.meaning_cn || '').trim();
      const partEnd = meaningCn.startsWith('\u3010') ? meaningCn.indexOf('\u3011') : -1;
      return {
        content: root.content || '',
        meaningCn,
        part: partEnd > 0 ? meaningCn.slice(0, partEnd + 1) : '',
        definitionCn: partEnd > 0 ? meaningCn.slice(partEnd + 1).trim() : meaningCn,
        rootType: root.root_type || '',
        note: root.note || '',
      };
    }),
    rootDefinition: item?.defn || '',
  };
}

function mapSynonyms(item) {
  return (item?.synonym_words || []).map((group) => ({
    pos: group.pos || '',
    definitionCn: group.definition_cn || '',
    words: (group.synonym_vocabularies || []).map((word) => word.word).filter(Boolean),
  })).filter((group) => group.words.length > 0);
}

function mapWordTree(item) {
  return (item?.word_tree || []).map((entry) => {
    const node = entry?.node_word || {};
    return {
      word: node.word || '',
      vocabularyId: node.id || '',
      definitions: (node.definitions || []).map((definition) => ({
        pos: definition.pos || '',
        definitionCn: definition.definition_cn || '',
        definition: definition.definition || '',
      })),
    };
  });
}

function mapNotes(item) {
  return (item?.notes || []).map((note) => ({
    id: note.id || '',
    originalId: note.original_id || note.id || '',
    collectionId: note.original_id && note.id !== note.original_id ? note.id : '',
    content: note.content || '',
    type: Number(note.type) || 0,
    contentType: Number(note.content_type) || 0,
    officialLabel: note.official_ext?.label || '',
    author: note.user_ext?.user_info?.nickname || '',
    userId: note.user_ext?.user_id || '',
    tagKey: Number(note.user_ext?.tag?.key || 0),
    tagValue: note.user_ext?.tag?.value || '',
    mediaUrls: (note.media_v2?.images || []).map((media) => media.url).filter(Boolean),
  }));
}

function mapMnemonic(item) {
  return (item?.mnemonic_cards || []).map((card) => ({
    id: card.id || '',
    markdownContent: card.markdown_content || '',
    tag: card.tag || '',
  }));
}

function mapPhrase(item) {
  return {
    content: item?.content || '',
    vocabularyId: item?.vocabulary_id || '',
    total: item?.total || 0,
    phrases: (item?.phrases || []).map((phrase) => ({
      content: phrase.content || '',
      tags: Array.isArray(phrase.tags) ? phrase.tags : [],
      senses: (phrase.senses || []).map((sense) => ({
        pos: sense.pos || '',
        definitionCn: sense.definition_cn || '',
      })),
    })),
  };
}

function mapCollins(item) {
  const definitions = item?.definitions || {};
  return {
    content: item?.content || '',
    definitions: {
      cn: (definitions.cn || []).map((entry) => ({ ...entry, dictId: entry.dict_id })),
      en: (definitions.en || []).map((entry) => ({ ...entry, dictId: entry.dict_id })),
      enV2: (definitions.en_v2 || []).map((entry) => ({ ...entry, dictId: entry.dict_id })),
    },
    examples: [],
  };
}

function mapCollinsExample(item) {
  return {
    contentEn: item?.content_en_v2 || item?.content_en || '',
    contentCn: item?.content_cn || '',
    audioUs: firstUrl(item?.audio?.us?.urls),
    audioUk: firstUrl(item?.audio?.uk?.urls),
    senseId: item?.sense_id || '',
  };
}

async function optionalBatch(path, ids, extra, idParam) {
  try {
    return await batchedJSON(path, ids, extra, idParam);
  } catch (error) {
    console.warn('optional study endpoint unavailable', path, error.message);
    return [];
  }
}

async function loadLiveStudyData() {
  const currentBook = await apiJSON('wordsapp/user_material_books/current', {}, 15000);
  const book = currentBook.materialbook || {};
  const bookId = currentBook.materialbook_id || book.id;
  const dictionaryId = book.dictionary_id || 'eeyvu';
  if (!bookId) throw new Error('current material book id missing');
  let sync = null;
  let syncRows = [];
  let ids = [];
  if (POKEDEX_CATEGORY_ID) {
    const payload = await apiJSON(`pokedex/categories/${encodeURIComponent(POKEDEX_CATEGORY_ID)}/words`, {
      page: 1,
      ipp: 60,
      book_id: bookId,
    }, 15000);
    const pokedexWords = payload?.words || [];
    ids = [...new Set(pokedexWords.map((item) => item.vocabulary_id).filter(Boolean))];
    syncRows = pokedexWords.map((item) => ({
      item_id: item.vocabulary_id,
      type: 0,
      schedule: Number(item.schedule || 0),
      failed_count: Number(item.failed_count || 0),
      unknown_count: Number(item.unknown_count || 0),
      first_seen_at: item.first_seen_at || '',
      updated_at: item.learning_updated_at || '',
      baseSchedule: Number(item.schedule || 0),
      baseFailedCount: Number(item.failed_count || 0),
      baseUnknownCount: Number(item.unknown_count || 0),
      baseFirstSeenAt: item.first_seen_at || '',
      baseSeen: Boolean(item.seen),
      pokedexSeen: Boolean(item.seen),
    }));
    pokedexStudyStats = {
      seen: Number(payload?.stats?.seen || 0),
      total: Number(payload?.stats?.total || payload?.category?.word_count || 0),
    };
    studySyncBookId = bookId;
    studySyncDate = payload?.date || '';
    studySyncLearningTime = 0;
    studySyncStartedAt = Date.now();
    studySyncDirty = false;
    studySyncRevision = 0;
  } else {
    sync = await apiJSON(`wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/sync`, {}, 15000);
    syncRows = [
      ...(sync?.c_not_finished_items || []).map((item) => ({ ...item, type: 1 })),
      ...(sync?.a_not_finished_items || []).map((item) => ({ ...item, type: 0 })),
    ].filter((item) => item.item_id);
    const reviewIds = syncRows.filter((item) => item.type === 1).map((item) => item.item_id);
    const newIds = syncRows.filter((item) => item.type === 0).map((item) => item.item_id);
    ids = window.ShanbeiStudyOrder.orderStudyIds(newIds, reviewIds, studySettings.studyOrder);
    studySyncBookId = bookId;
    studySyncDate = sync?.date || '';
    studySyncLearningTime = Number(sync?.learning_time || 0);
    studySyncStartedAt = Date.now();
    studySyncDirty = false;
    studySyncRevision = 0;
  }
  const syncById = new Map(syncRows.map((item) => [item.item_id, {
    ...item,
    baseSchedule: Number(item.schedule || 0),
    baseFailedCount: Number(item.failed_count || 0),
    baseUnknownCount: Number(item.unknown_count || 0),
  }]));
  if (!ids.length) throw new Error('live study task is empty');

  const [senseRows, exampleRows] = await Promise.all([
    batchedJSON('wordsapp/vocab/vocab_senses', ids, { dict_id: dictionaryId, use_cdn: 'redirect' }, 'vocab_ids'),
    batchedJSON('wordsapp/vocab/vocab_examples', ids, { dict_id: dictionaryId, use_cdn: 'redirect' }, 'vocab_ids'),
  ]);
  if (!senseRows.length) throw new Error('live vocabulary senses are empty');

  const [rootRows, synonymRows, affixRows, mnemonicRows, phraseRows, noteRows, collinsRows, collinsExampleRows, extExampleRows, examFrequencyRows] = await Promise.all([
    optionalBatch('abc/applets/single_roots', ids, {}, 'vocabulary_ids'),
    optionalBatch('abc/applets/synonym_words', ids, {}, 'vocabulary_ids'),
    optionalBatch('abc/applets/affixes', ids, {}, 'vocabulary_ids'),
    optionalBatch('learningcopilot/vocab/mnemonic_cards', ids, {}, 'vocab_ids'),
    optionalBatch('apollo/phrase/user_phrase_words/vocab_ids', ids, { allow_limited_access: 'true' }, 'vocab_ids'),
    Promise.all(ids.map((id) => apiJSON(`wordsapp/user_vocab_notes/vocab_detail/agg?vocab_id=${encodeURIComponent(id)}`, {}, 10000).catch(() => null))),
    baydnJSON(`abc/applets/collins/batch/vocabulary_senses?ids=${encodeURIComponent(ids.join(','))}`).catch(() => []),
    baydnJSON(`abc/applets/collins/batch/vocabulary_examples?ids=${encodeURIComponent(ids.join(','))}`).catch(() => []),
    optionalBatch('wordsapp/vocab/ext_examples', ids, { dict_id: dictionaryId, with_ext_example_count_desc: 'true', with_highlights: 'true' }, 'vocab_ids'),
    optionalBatch('abc/words/vocabularies/batch/vocabulary_freqs', ids, { book_id: bookId, dict_id: dictionaryId }, 'ids'),
  ]);

  const senseMap = new Map(senseRows.map((item) => [item.vocabulary_id || item.id, item]));
  const exampleMap = new Map(exampleRows.map((item) => [item.vocab_id || item.vocabulary_id, item]));
  const rootMap = new Map(rootRows.map((item) => [item.vocabulary_id, item]));
  const synonymMap = new Map(synonymRows.map((item) => [item.vocabulary_id, item]));
  const affixMap = new Map(affixRows.map((item) => [item.vocabulary_id, item]));
  const mnemonicMap = new Map(mnemonicRows.map((item) => [item.vocab_id, item]));
  const phraseMap = new Map(phraseRows.map((item) => [item.vocabulary_id, item]));
  const noteMap = new Map(ids.map((id, index) => [id, noteRows[index]]));
  const collinsMap = new Map((Array.isArray(collinsRows) ? collinsRows : []).map((item) => [item.id, item]));
  const collinsExamples = Array.isArray(collinsExampleRows) ? collinsExampleRows : [];
  const extExampleMap = new Map(extExampleRows.map((item) => [item.vocab_id || item.vocabulary_id, item]));
  const examFrequencyMap = new Map(examFrequencyRows.map((item) => [item.id, item]));

  await loadAudioManifest();
  studyWords = ids.map((id) => {
    const base = mapBaseWord(senseMap.get(id) || {});
    const collins = mapCollins(collinsMap.get(id));
    collins.examples = collinsExamples
      .filter((item) => (item.vocabulary_id || item.id) === id)
      .map(mapCollinsExample);
    return {
      ...base,
      example: mapExample(exampleMap.get(id)),
      examples: (exampleMap.get(id)?.examples || []).map((entry) => mapExample({ examples: [entry] })),
      ...mapRoots(rootMap.get(id)),
      synonyms: mapSynonyms(synonymMap.get(id)),
      notes: mapNotes(noteMap.get(id)),
      wordTree: mapWordTree(affixMap.get(id)),
      collins,
      mnemonic: mapMnemonic(mnemonicMap.get(id)),
      phrase: mapPhrase(phraseMap.get(id)),
      examFrequency: mapExamFrequency(examFrequencyMap.get(id)),
      pastExam: mapPastExam(extExampleMap.get(id)),
      studySync: syncById.get(id) || null,
    };
  }).filter((item) => item.vocabId && item.word);
  if (!studyWords.length) throw new Error('live study words could not be mapped');
  currentIndex = 0;
  renderCurrentWord();
  updateStudyProgress();
  hideDetail();
}

function stopCurrentAudio() {
  if (!activeAudio) return;
  try {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  } catch {}
  activeAudio = null;
}

function unlockAudioPlayback() {
  if (audioUnlockAttempted) return;
  audioUnlockAttempted = true;
  const audio = new Audio(SILENT_AUDIO_DATA);
  audio.muted = true;
  audio.play().then(() => {
    audio.pause();
    document.removeEventListener('pointerdown', unlockAudioPlayback, true);
    document.removeEventListener('keydown', unlockAudioPlayback, true);
    const pending = pendingAutoPlayEntries;
    pendingAutoPlayEntries = null;
    if (pending?.length) void playAutoSequence(pending);
  }).catch(() => {
    audioUnlockAttempted = false;
  });
}

document.addEventListener('pointerdown', unlockAudioPlayback, { capture: true, passive: true });
document.addEventListener('keydown', unlockAudioPlayback, { capture: true });

// ReadView.F()/s() auto-plays the current word through WordsSettingDao.k().
// DetailView.m() builds its queue from switch_word_auto_play and
// switch_example_auto_play; both native switches default to true.
function playAutoSequence(entries) {
  const generation = ++audioPlaybackGeneration;
  pendingAutoPlayEntries = null;
  stopCurrentAudio();
  return (async () => {
    for (const [url, kind] of entries) {
      if (!url || generation !== audioPlaybackGeneration) return;
      await new Promise((resolve) => {
        const audio = new Audio(url);
        audio.preload = 'auto';
        activeAudio = audio;
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (activeAudio === audio) activeAudio = null;
          resolve();
        };
        audio.addEventListener('ended', finish, { once: true });
        audio.addEventListener('error', finish, { once: true });
        audio.play().catch(() => {
          if (kind) console.debug(`${kind} auto-play was blocked`);
          if (generation === audioPlaybackGeneration) pendingAutoPlayEntries = entries;
          finish();
        });
      });
    }
  })();
}

function playPromptAutoAudio() {
  if (!studySettings.wordAutoPlay) return;
  void playAutoSequence([[wordAudioUrl, '\u5355\u8bcd']]);
}

function playDetailAutoAudio() {
  const entries = [];
  if (studySettings.wordAutoPlay) entries.push([wordAudioUrl, '\u5355\u8bcd']);
  if (studySettings.exampleAutoPlay) entries.push([exampleAudioUrl, '\u4f8b\u53e5']);
  if (entries.length) void playAutoSequence(entries);
}

async function playUrl(url, kind) {
  if (!url) {
    void 0;
    return;
  }
  audioPlaybackGeneration += 1;
  pendingAutoPlayEntries = null;
  stopCurrentAudio();
  try {
    const audio = new Audio(url);
    activeAudio = audio;
    const clear = () => { if (activeAudio === audio) activeAudio = null; };
    audio.addEventListener('ended', clear, { once: true });
    audio.addEventListener('error', () => { clear(); void 0; }, { once: true });
    await audio.play();
  } catch (error) {
    activeAudio = null;
    void 0;
  }
}

function studySyncItem(item) {
  if (!item) return null;
  return {
    failed_count: Number(item.failed_count || 0),
    first_seen_at: item.first_seen_at || '',
    item_id: item.item_id || '',
    schedule: Number(item.schedule || 0),
    type: Number(item.type || 0),
    unknown_count: Number(item.unknown_count || 0),
    updated_at: item.updated_at || '',
  };
}

function buildStudySyncPayload() {
  const rows = studyWords.map((word) => word.studySync).filter(Boolean);
  const aItems = rows.filter((item) => item.type === 0 && item.schedule !== 3);
  const aItemsKnown = rows.filter((item) => item.type === 0 && item.schedule === 3);
  const cItems = rows.filter((item) => item.type === 1 && item.schedule !== 3);
  const cItemsKnown = rows.filter((item) => item.type === 1 && item.schedule === 3);
  return {
    a_items: aItems.map(studySyncItem),
    a_items_known: aItemsKnown.map(studySyncItem),
    c_items: cItems.map(studySyncItem),
    c_items_known: cItemsKnown.map(studySyncItem),
    date: studySyncDate,
    learning_time: studySyncLearningTime + Math.max(0, Math.floor((Date.now() - studySyncStartedAt) / 1000)),
  };
}

async function flushStudySync(keepalive = false) {
  if (!studySyncDirty || !studySyncBookId) return false;
  if (studySyncInFlight) return studySyncInFlight;
  studySyncDirty = false;
  const revision = studySyncRevision;
  const body = JSON.stringify(buildStudySyncPayload());
  const path = `/shanbay-api/wordsapp/user_material_books/${encodeURIComponent(studySyncBookId)}/learning/items/sync`;
  studySyncInFlight = fetch(path, {
    method: 'PUT',
    cache: 'no-store',
    keepalive,
    headers: { 'content-type': 'application/json; charset=UTF-8' },
    body,
  }).then(async (response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return true;
  }).catch((error) => {
    studySyncDirty = true;
    console.warn('study item sync failed', error.message);
    return false;
  }).finally(() => {
    studySyncInFlight = null;
    if (studySyncDirty && studySyncRevision !== revision) scheduleStudySyncFlush();
  });
  return studySyncInFlight;
}

function scheduleStudySyncFlush() {
  studySyncDirty = true;
  studySyncRevision += 1;
  window.clearTimeout(studySyncTimer);
  studySyncTimer = window.setTimeout(() => flushStudySync(false), 500);
}

function setSchedulerUnscheduled(mode = 'default') {
  const unscheduled = mode !== 'default';
  if (schedulerActions) schedulerActions.hidden = unscheduled;
  if (schedulerUnscheduled) schedulerUnscheduled.hidden = !unscheduled;
  if (!unscheduled) return;
  const later = mode === 'later';
  if (schedulerUnscheduledIcon) {
    schedulerUnscheduledIcon.src = later
      ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_fighting_v2.webp'
      : '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_good_job_v2.webp';
  }
  if (schedulerUnscheduledText) {
    schedulerUnscheduledText.textContent = later ? '\u7a0d\u540e\u7ee7\u7eed\u5b66\u4e60' : '\u518d\u4e5f\u4e0d\u5b66\u4e86';
  }
}

function setStudyUndoVisible(visible) {
  if (!visible) setSchedulerUnscheduled('default');
}

function recordStudyResult(outcome, failedDelta = 1.5) {
  const word = studyWords[currentIndex];
  const item = word?.studySync;
  if (!item) return;
  if (word.studyResult === outcome) {
    setStudyUndoVisible(true);
    return;
  }
  const previousPokedexState = pokedexItemState(item);
  if (outcome === 'known') {
    item.schedule = 3;
    item.failed_count = -1;
    item.unknown_count = Number(item.baseUnknownCount || 0);
  } else {
    item.schedule = 1;
    item.failed_count = Number(item.baseFailedCount || 0) + failedDelta;
    item.unknown_count = Number(item.baseUnknownCount || 0) + 1;
  }
  if (POKEDEX_CATEGORY_ID && outcome === 'known') {
    item.first_seen_at = item.first_seen_at || new Date().toISOString();
    item.pokedexSeen = true;
    adjustPokedexStudyStats(previousPokedexState, pokedexItemState(item));
  }
  word.studyResult = outcome;
  updateStudyProgress();
  scheduleStudySyncFlush();
}

function undoStudyResult() {
  const word = studyWords[currentIndex];
  const item = word?.studySync;
  if (!item || !word.studyResult) return;
  const previousPokedexState = pokedexItemState(item);
  item.schedule = Number(item.baseSchedule || 0);
  item.failed_count = Number(item.baseFailedCount || 0);
  item.unknown_count = Number(item.baseUnknownCount || 0);
  if (POKEDEX_CATEGORY_ID) {
    item.first_seen_at = item.baseFirstSeenAt || '';
    item.pokedexSeen = Boolean(item.baseSeen);
    adjustPokedexStudyStats(previousPokedexState, pokedexItemState(item));
  }
  word.studyResult = null;
  setStudyUndoVisible(false);
  updateStudyProgress();
  scheduleStudySyncFlush();
}

function advanceWord() {
  setStudyUndoVisible(false);
  if (currentIndex >= studyWords.length - 1) {
    flushStudySync(false);
    showFinish();
    return;
  }
  hideDetail();
  currentIndex += 1;
  renderCurrentWord();
  if (studySyncDirty) flushStudySync(false);
}

document.querySelectorAll('[data-reveal]').forEach((button) => {
  button.addEventListener('click', () => {
    const state = app.dataset.studyState;
    if (state === 'hint') {
      if (button.dataset.reveal === 'known') {
        recordStudyResult('known');
        revealDefinition();
      } else {
        markHinted();
        recordStudyResult('unknown');
        revealDefinition();
      }
      return;
    }
    if (button.dataset.reveal === 'known') {
      recordStudyResult('known');
    } else {
      markHinted();
      recordStudyResult('unknown');
    }
    revealDefinition();
  });
});
revealButton.addEventListener('click', () => {
  markHinted();
  showHint();
});
document.querySelector('.easy-tag').addEventListener('click', (event) => {
  event.stopPropagation();
  recordStudyResult('known');
  advanceWord();
});

function openStudyLeaveDialog() {
  studyLeaveDialog.hidden = false;
}

function closeStudyLeaveDialog() {
  studyLeaveDialog.hidden = true;
}

studyBackButton?.addEventListener('click', (event) => {
  event.preventDefault();
  openStudyLeaveDialog();
});
studyLeaveBackdrop?.addEventListener('click', closeStudyLeaveDialog);
studyStayButton?.addEventListener('click', closeStudyLeaveDialog);
studyLeaveButton?.addEventListener('click', () => {
  void flushStudySync(false);
  if (POKEDEX_CATEGORY_ID) controllerOptions.navigateInternal('/course');
  else window.location.href = './index.html';
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !studyLeaveDialog.hidden) closeStudyLeaveDialog();
});

document.querySelector('#nextWord').addEventListener('click', advanceWord);

shanbayTab.addEventListener('click', () => setDictionary('shanbay', true));
collinsTab.addEventListener('click', () => setDictionary('collins', true));

document.querySelector('[data-android-id$="btn_unknown"]')?.addEventListener('click', (event) => {
  event.stopPropagation();
  recordStudyResult('unknown', 1);
  setSchedulerUnscheduled('later');
});
document.querySelector('[data-android-id$="btn_discard"]')?.addEventListener('click', (event) => {
  event.stopPropagation();
  recordStudyResult('known');
  setSchedulerUnscheduled('never');
});

document.querySelector('#undoEasy')?.addEventListener('click', (event) => {
  event.stopPropagation();
  undoStudyResult();
  setSchedulerUnscheduled('default');
});

document.addEventListener('click', (event) => {
  const token = event.target instanceof Element ? event.target.closest('[data-lookup-word]') : null;
  if (token) {
    event.preventDefault();
    event.stopPropagation();
    void openWordLookup(token.dataset.lookupWord, token);
  }
});
document.addEventListener('keydown', (event) => {
  if (!wordLookupDialog.hidden && event.key === 'Escape') {
    event.preventDefault();
    closeWordLookup();
    return;
  }
  const token = event.target instanceof Element ? event.target.closest('[data-lookup-word]') : null;
  if (token && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    void openWordLookup(token.dataset.lookupWord, token);
  }
});

document.querySelector('.audio-row').addEventListener('click', () => playUrl(wordAudioUrl, '单词'));
document.querySelector('.detail-word-row button').addEventListener('click', () => playUrl(wordAudioUrl, '单词'));
document.querySelector('.detail-word-head').addEventListener('click', (event) => {
  if (event.target.closest('button')) return;
  playUrl(wordAudioUrl, '\u5355\u8bcd');
});
document.querySelector('.word').addEventListener('click', () => playUrl(wordAudioUrl, '\u5355\u8bcd'));
document.querySelector('#exampleList').addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('.dictionary-example__audio') : null;
  if (!button) return;
  playUrl(button.dataset.audioUrl || exampleAudioUrl, '\u4f8b\u53e5');
});
document.querySelector('#hintExampleAudio').addEventListener('click', () => playUrl(exampleAudioUrl, '提示例句'));

async function submitFinishCheckin() {
  if (!finishCheckinButton || finishCheckinButton.disabled) return;
  finishCheckinButton.disabled = true;
  finishCheckinButton.textContent = '打卡中…';
  try {
    const response = await fetch('/shanbay-api/uc/checkin/logs', { method: 'POST', cache: 'no-store' });
    if (!response.ok) throw new Error(String(response.status));
    finishCheckinButton.textContent = '今日已打卡';
    ShanbayApi.markSource('api');
    showToast('打卡成功');
  } catch (error) {
    try {
      const status = await apiJSON('uc/checkin/status');
      if (status.status === 'HAVE_CHECKIN') {
        finishCheckinButton.textContent = '今日已打卡';
        return;
      }
    } catch {}
    finishCheckinButton.disabled = false;
    finishCheckinButton.textContent = `打卡失败：${error.message}`;
  }
}

finishCheckinButton?.addEventListener('click', submitFinishCheckin);

window.addEventListener('pagehide', () => {
  stopCurrentAudio();
  if (studySyncDirty) flushStudySync(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && studySyncDirty) flushStudySync(true);
});
document.querySelector('#collinsExampleAudio').addEventListener('click', () => playUrl(collinsExampleAudioUrl, '柯林斯例句'));

async function apiJSON(path, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`/shanbay-api/${path}`, { ...options, cache: 'no-store', signal: controller.signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.msg || data.message || `HTTP ${response.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function escapeAiText(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderAiMarkdown(markdown) {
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

function renderAiAnswer(answer) {
  document.querySelector('#aiAskQuestion').textContent = answer.question?.content || '';
  const answerNode = document.querySelector('#aiAskAnswer');
  answerNode.classList.remove('is-expanded');
  answerNode.dataset.answerSource = String(answer.source || '');
  answerNode.dataset.questionLibraryMatched = answer.source === 'local_question_library' ? String(Boolean(answer.matched)) : '';
  answerNode.innerHTML = renderAiMarkdown(answer.answer?.markdown_content || answer.answer?.content || '');
  const suggestions = answer.reco_quesitons || answer.reco_questions || [];
  document.querySelector('#aiAskSuggestions').innerHTML = suggestions.map((item) => (
    `<button class="ai-ask-suggestion" type="button" data-question-id="${item.id}">${escapeAiText(item.content)}</button>`
  )).join('');
  document.querySelectorAll('.ai-ask-suggestion').forEach((button) => {
    button.addEventListener('click', () => loadAiAnswer(button.dataset.questionId));
  });
  requestAnimationFrame(() => {
    document.querySelector('#aiAskExpand').hidden = answerNode.scrollHeight <= answerNode.clientHeight;
  });
}

function renderAiProgress(answer) {
  document.querySelector('#aiAskQuestion').textContent = answer.question?.content || '';
  document.querySelector('#aiAskAnswer').innerHTML = renderAiMarkdown(answer.answer?.markdown_content || answer.answer?.content || '');
}

function isFinalAiAnswer(answer) {
  const status = Number(answer?.answer?.status);
  return status === 2 || Array.isArray(answer?.reco_questions) || Array.isArray(answer?.reco_quesitons);
}

async function pollAiAnswerStream(questionId) {
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    const answer = await apiJSON(`learningcopilot/vocab_copilot/custom_question_answer/${encodeURIComponent(questionId)}/stream`, {}, 6000);
    const status = Number(answer?.answer?.status);
    if ([-99, 30, 40, 50].includes(status)) throw new Error(answer?.msg || `AI answer status ${status}`);
    if (answer?.answer?.content) renderAiProgress(answer);
    if (isFinalAiAnswer(answer)) return answer;
    await new Promise((resolve) => setTimeout(resolve, 900));
  }
  throw new Error('AI 回答超时');
}

async function loadAiAnswer(questionId) {
  if (!activeAiContext || !questionId) return false;
  try {
    const answer = await apiJSON(`learningcopilot/vocab_copilot/pre_vocab_question_answer/${questionId}?position=2`);
    renderAiAnswer(answer);
    return true;
  } catch (error) {
    console.warn('AI answer live API unavailable', error.message);
    void 0;
    return false;
  }
}

function renderAiQuickQuestions(payload) {
  quickQuestionsPayload = payload || { user_questions: [], hot_questions: [] };
  const container = document.querySelector('#studyAiQuickAsk .ai-ask-quick__capsules');
  if (!container) return;
  const questions = quickQuestionsPayload.user_questions || [];
  const buttons = questions.map((item) => {
    const button = element('button', '', item.name || '');
    button.type = 'button';
    button.addEventListener('click', () => submitStudyQuickQuestion(item));
    return button;
  });
  const config = element('button', 'ai-quick-config', '\u5feb\u6377\u63d0\u95ee');
  config.type = 'button';
  config.addEventListener('click', () => studyQuickAskConfig.open(quickQuestionsPayload));
  container.replaceChildren(...buttons, config);
}

const studyQuickAskConfig = window.ShanbayQuickAskConfig.create({
  request: (path, options) => apiJSON(path, options),
  toast: showToast,
  onChange: (payload) => renderAiQuickQuestions(payload),
});

async function streamStudyShortcutQuestion(item, onContent) {
  if (!activeAiContext?.vocabId) throw new Error('\u5f53\u524d\u8bcd\u6761\u7f3a\u5c11 vocab_id');
  const response = await fetch('/sse-api/learningcopilot/sse/vocab_copilot/shortcut_question', {
    method: 'POST',
    cache: 'no-store',
    headers: { Accept: 'text/event-stream', 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({
      content: item.name,
      shortcut_question_type: Number(item.type) === 0 ? 1 : 2,
      vocab_id: activeAiContext.vocabId,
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
    if (!line) { dispatch(); return; }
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

async function submitStudyQuickQuestion(item) {
  if (!item?.name) return;
  const form = document.querySelector('#aiAskForm');
  if (form.dataset.busy === 'true') return;
  form.dataset.busy = 'true';
  document.querySelector('#aiAskQuestion').textContent = item.name;
  document.querySelector('#aiAskAnswer').textContent = '\u6b63\u5728\u751f\u6210\u2026';
  document.querySelector('#aiAskSuggestions').replaceChildren();
  const quickButtons = [...document.querySelectorAll('#studyAiQuickAsk button')];
  quickButtons.forEach((button) => { button.disabled = true; button.classList.add('is-busy'); });
  try {
    const content = await streamStudyShortcutQuestion(item, (text) => {
      document.querySelector('#aiAskAnswer').innerHTML = renderAiMarkdown(text);
    });
    renderAiAnswer({ question: { content: item.name }, answer: { content, status: 2 }, reco_questions: [] });
  } catch (error) {
    try {
      const submitted = await apiJSON('learningcopilot/vocab_copilot/custom_vocab_question', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ content: item.name, stream: true, vocab_id: activeAiContext.vocabId }),
      }, 3000);
      const finalAnswer = await pollAiAnswerStream(submitted.id);
      renderAiAnswer(finalAnswer);
    } catch (fallbackError) {
      document.querySelector('#aiAskAnswer').textContent = `AI \u56de\u7b54\u5931\u8d25\uff1a${fallbackError.message}`;
      void 0;
    }
  } finally {
    form.dataset.busy = 'false';
    quickButtons.forEach((button) => { button.disabled = false; button.classList.remove('is-busy'); });
  }
}

function aiContextFor(item) {
  const vocabId = String(item?.vocabId || item?.vocabularyId || '');
  const word = String(item?.word || item?.name || '');
  return vocabId ? { vocabId, word } : null;
}

function closeAiAsk() {
  document.querySelector('#aiAskDialog').hidden = true;
  app.classList.remove('is-search-ai-ask');
}

async function openAiAsk(item = studyWords[currentIndex], source = 'study') {
  const context = aiContextFor(item);
  activeAiContext = context;
  app.classList.toggle('is-search-ai-ask', source === 'search-detail');
  const dialog = document.querySelector('#aiAskDialog');
  dialog.hidden = false;
  document.querySelector('#aiAskQuestion').textContent = '\u6b63\u5728\u8bfb\u53d6 AI \u95ee\u7b54\u2026';
  document.querySelector('#aiAskAnswer').textContent = '';
  document.querySelector('#aiAskSuggestions').replaceChildren();
  if (!context) {
    document.querySelector('#aiAskQuestion').textContent = 'AI \u95ee\u7b54\u6682\u65f6\u4e0d\u53ef\u7528';
    return;
  }
  try {
    const [status, reco, quickQuestions] = await Promise.all([
      apiJSON('wordsapp/vocab_copilot_status'),
      apiJSON(`learningcopilot/vocab_copilot/${encodeURIComponent(context.vocabId)}/reco_pre_vocab_questions/?fail_count=0.0&vocab_type=2&position=2`),
      apiJSON('wordsapp/vocab_copilot/questions').catch(() => null),
    ]);
    renderAiQuickQuestions(quickQuestions);
    if (!status.is_available) throw new Error('\u4eca\u65e5 AI \u95ee\u7b54\u4e0d\u53ef\u7528');
    const questionId = reco.reco_questions?.[0]?.id;
    if (!questionId) throw new Error('\u672a\u8fd4\u56de\u63a8\u8350\u95ee\u9898');
    if (!await loadAiAnswer(questionId)) throw new Error('AI \u56de\u7b54\u63a5\u53e3\u4e0d\u53ef\u7528');
  } catch (error) {
    document.querySelector('#aiAskQuestion').textContent = 'AI \u95ee\u7b54\u6682\u65f6\u4e0d\u53ef\u7528';
    document.querySelector('#aiAskAnswer').textContent = '';
    void 0;
  }
}

studyCollectButton?.addEventListener('click', toggleCollection);

document.querySelector('#aiAskOpen')?.addEventListener('click', () => openAiAsk());
document.querySelector('#aiAskClose')?.addEventListener('click', closeAiAsk);
document.querySelector('#aiAskExpand')?.addEventListener('click', (event) => {
  const answer = document.querySelector('#aiAskAnswer');
  answer.classList.add('is-expanded');
  event.currentTarget.hidden = true;
});
async function submitAiQuestion(content) {
  const item = activeAiContext;
  const form = document.querySelector('#aiAskForm');
  const submit = form.querySelector('button[type="submit"]');
  const question = document.querySelector('#aiAskQuestion');
  const answerNode = document.querySelector('#aiAskAnswer');
  if (!item || !content.trim() || form.dataset.busy === 'true') return;
  form.dataset.busy = 'true';
  submit.disabled = true;
  question.textContent = content.trim();
  answerNode.textContent = '\u6b63\u5728\u601d\u8003\u2026';
  document.querySelector('#aiAskSuggestions').replaceChildren();
  try {
    const submitted = await apiJSON('learningcopilot/vocab_copilot/custom_vocab_question', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ content: content.trim(), stream: true, vocab_id: item.vocabId }),
    }, 3000);
    const finalAnswer = await pollAiAnswerStream(submitted.id);
    renderAiAnswer(finalAnswer);
    document.querySelector('#aiAskInput').value = '';
  } catch (error) {
    answerNode.textContent = `AI \u56de\u7b54\u5931\u8d25\uff1a${error.message}`;
    void 0;
  } finally {
    form.dataset.busy = 'false';
    submit.disabled = false;
  }
}

document.querySelector('#aiAskForm')?.addEventListener('submit', (event) => {
  event.preventDefault();
  submitAiQuestion(document.querySelector('#aiAskInput').value);
});

function resetStudyData() {
  setText('.word', '');
  setText('.detail-word-row h1', '');
  setText('.audio-row > span', '');
  setText('#detailState [data-android-id$="tv_ipa"]', '');
  setText('[data-android-id="com.shanbay.sentence:id/tv_progress_review"]', '--/--');
  setText('[data-android-id="com.shanbay.sentence:id/tv_progress_new"]', '--/--');
  setText('#shanbayDefinitionCn', '');
  setText('.dictionary-example__en', '');
  setText('.dictionary-example__cn', '');
  document.querySelector('#exampleList')?.replaceChildren();
  setText('#collinsDefinitionCn', '');
  setText('#collinsExampleEn', '');
  setText('#collinsExampleCn', '');
  detailState.hidden = true;
  finishState.hidden = true;
  hintState.hidden = true;
  resetPromptState();
}

async function boot() {
  ShanbayApi.markSource('loading');
  resetStudyData();
  try {
    await loadCollinsAccess();
    await loadLiveStudyData();
    ShanbayApi.markSource('api');
  } catch (apiError) {
    console.warn('study live API unavailable', apiError.message);
    ShanbayApi.markSource('unavailable', { reason: apiError.message });
    void 0;
  }
}

boot();

  return () => {
    environment.cleanup();
  };
}
