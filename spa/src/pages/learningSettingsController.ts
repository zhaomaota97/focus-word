// Generated from the reverse-engineered learning-settings.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface LearningSettingsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountLearningSettingsController(root: HTMLElement, controllerOptions: LearningSettingsControllerOptions): () => void {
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

const STORAGE_KEY = 'shanbay.learningSettings.v1';
const STUDY_SETTINGS_KEY = 'shanbay.study.settings.v1';
const DEFAULT_STUDY_SETTINGS = Object.freeze({
  handMode: 'both', studyMode: 'read', spellMode: 'word', swipeSpell: true,
  audioType: 'us', wordAutoPlay: true, exampleAutoPlay: true, fontSize: 1,
});
const DEFAULTS = {
  spellMode: false,
  swipeSpell: true,
  wordAutoPlay: true,
  exampleAutoPlay: true,
  collinsFirst: false,
  studyOrder: 'review',
  audioType: 'us',
  homeStudyMode: 'standard',
  fontSize: 'normal',
  fontStyle: 'default',
  buttonMode: 'both',
  collinsDict: 'cn_en',
};
const OPTIONS = {
  studyOrder: {
    title: '每日学习顺序',
    groupId: 'radio_group_study_order',
    target: '[data-android-id$="tv_learn_order_content"]',
    values: [
      { value: 'review', label: '复习优先', display: '先学复习词', id: 'radio_item_study_order_review' },
      { value: 'new', label: '新词优先', display: '先学新词', id: 'radio_item_study_order_new' },
      { value: 'mix', label: '混合学习', display: '混合学习', id: 'radio_item_study_order_mix' },
    ],
  },
  audioType: {
    title: '单词发音',
    groupId: 'radio_group_audio_type',
    target: '[data-android-id$="tv_audio_type_content"]',
    values: [
      { value: 'us', label: '美音', display: '美音', id: 'radio_item_audio_type_us' },
      { value: 'uk', label: '英音', display: '英音', id: 'radio_item_audio_type_uk' },
    ],
  },
  homeStudyMode: {
    title: '首页模式',
    groupId: 'radio_group_home_study_mode',
    target: '[data-android-id$="tv_home_study_mode_content"]',
    values: [
      { value: 'standard', label: '通用模式', display: '通用模式', id: 'radio_item_home_study_standard_mode' },
      { value: 'pg', label: '考研模式', display: '考研模式', id: 'radio_item_home_study_pg_mode' },
    ],
  },
  fontSize: {
    title: '字号大小设置',
    groupId: 'radio_group_font_size',
    target: '[data-android-id$="tv_font_size_level_content"]',
    values: [
      { value: 'normal', label: '标准', display: '默认大小', id: 'radio_item_font_size_normal' },
      { value: 'big', label: '大字', display: '大字', id: 'radio_item_font_size_big' },
    ],
  },
  fontStyle: {
    title: '字体设置',
    groupId: 'radio_group_font_style',
    target: '[data-android-id$="tv_font_style_content"]',
    values: [
      { value: 'default', label: '默认字体', display: '默认字体', id: 'radio_item_font_style_default' },
      { value: 'exam', label: '试卷字体', display: '试卷字体', id: 'radio_item_font_style_exam' },
    ],
  },
  buttonMode: {
    title: '认识/不认识 按钮',
    groupId: 'radio_group_ui_mode',
    target: '[data-android-id$="tv_learn_btn_mode_content"]',
    values: [
      { value: 'both', label: '双手', display: '双手模式', id: 'radio_item_ui_both_hands_mode' },
      { value: 'single', label: '单手', display: '单手模式', id: 'radio_item_single_hand_mode' },
    ],
  },
  collinsDict: {
    title: '柯林斯词典释义',
    groupId: 'radio_group_collins_dict',
    target: '[data-android-id$="tv_collins_dict_content"]',
    values: [
      { value: 'cn_en', label: '中英双解', display: '中英双解', id: 'radio_item_collins_dict_cn_en' },
      { value: 'en', label: '英解', display: '英解', id: 'radio_item_collins_dict_en' },
    ],
  },
};
const toast = document.querySelector('#learningToast');
const sheet = document.querySelector('#optionSheet');
const backdrop = document.querySelector('#optionBackdrop');
const optionList = document.querySelector('#optionList');
const optionTitle = document.querySelector('#optionTitle');
let activeOption = '';
let timer = 0;

function parseStoredSettings(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}
function applyStudySettingsToLearning(state, study) {
  if (!study) return state;
  return {
    ...state,
    spellMode: study.studyMode === 'spell',
    swipeSpell: Boolean(study.swipeSpell),
    audioType: study.audioType === 'uk' ? 'uk' : 'us',
    wordAutoPlay: Boolean(study.wordAutoPlay),
    exampleAutoPlay: Boolean(study.exampleAutoPlay),
    buttonMode: study.handMode === 'single' ? 'single' : 'both',
  };
}
function readState() {
  const learning = parseStoredSettings(STORAGE_KEY);
  const base = { ...DEFAULTS, ...(learning || {}) };
  const study = parseStoredSettings(STUDY_SETTINGS_KEY);
  const learningUpdatedAt = Number(learning?.updatedAt || 0);
  const studyUpdatedAt = Number(study?.updatedAt || 0);
  if (study && (!learning || studyUpdatedAt > learningUpdatedAt)) {
    return applyStudySettingsToLearning(base, study);
  }
  return base;
}
function saveState(state) {
  const updatedAt = Date.now();
  const nextLearning = { ...state, updatedAt };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLearning));
  const currentStudy = parseStoredSettings(STUDY_SETTINGS_KEY);
  const nextStudy = {
    ...DEFAULT_STUDY_SETTINGS,
    ...(currentStudy || {}),
    handMode: nextLearning.buttonMode === 'single' ? 'single' : 'both',
    studyMode: nextLearning.spellMode ? 'spell' : 'read',
    swipeSpell: Boolean(nextLearning.swipeSpell),
    audioType: nextLearning.audioType === 'uk' ? 'uk' : 'us',
    wordAutoPlay: Boolean(nextLearning.wordAutoPlay),
    exampleAutoPlay: Boolean(nextLearning.exampleAutoPlay),
    studyOrder: ['review', 'new', 'mix'].includes(nextLearning.studyOrder) ? nextLearning.studyOrder : 'review',
    updatedAt,
  };
  localStorage.setItem(STUDY_SETTINGS_KEY, JSON.stringify(nextStudy));
}
function showToast(message) {
  clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}
function setSwitchControl(control, on) {
  control.classList.toggle('is-on', Boolean(on));
  control.setAttribute('aria-checked', String(Boolean(on)));
}
function applyState(state) {
  document.querySelectorAll('[data-switch]').forEach((control) => {
    setSwitchControl(control, state[control.dataset.switch]);
  });
  Object.entries(OPTIONS).forEach(([key, def]) => {
    const selected = def.values.find((item) => item.value === state[key]) || def.values[0];
    const target = document.querySelector(def.target);
    if (target) target.textContent = selected.display;
  });
}
function closeSheet() {
  sheet.hidden = true;
  backdrop.hidden = true;
  activeOption = '';
}
function openSheet(key) {
  const def = OPTIONS[key];
  if (!def) return;
  activeOption = key;
  const state = readState();
  optionTitle.textContent = def.title;
  optionList.innerHTML = `<div id="${def.groupId}" data-android-id="com.shanbay.sentence:id/${def.groupId}" role="radiogroup">${def.values.map((item) => `<button class="option-item" type="button" role="radio" aria-checked="${state[key] === item.value}" data-value="${item.value}" data-android-id="com.shanbay.sentence:id/${item.id}"><span>${item.label}</span><b>${state[key] === item.value ? '<img src="/apk-resources/res/drawable-h5/biz_words_study_note_type_chip_check.svg" alt="">' : ''}</b></button>`).join('')}</div>`;
  optionList.querySelectorAll('.option-item').forEach((button) => button.addEventListener('click', async () => {
    const optionKey = activeOption;
    const value = button.dataset.value;
    const next = readState();
    next[optionKey] = value;
    saveState(next);
    applyState(next);
    closeSheet();
    if (optionKey === 'homeStudyMode' && value === 'pg') {
      try {
        await window.ShanbayApi.request('/wordsapp/postgraduate_mode_v2/sensors_set', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ is_new_mode: false }),
        });
        void 0;
      } catch {
        void 0;
      }
      return;
    }
    void 0;
  }));
  sheet.hidden = false;
  backdrop.hidden = false;
}
function toggleSwitch(control) {
  const next = readState();
  next[control.dataset.switch] = !control.classList.contains('is-on');
  saveState(next);
  applyState(next);
  void 0;
}


document.querySelectorAll('[data-switch]').forEach((control) => control.addEventListener('click', () => toggleSwitch(control)));
document.querySelectorAll('[data-option]').forEach((row) => row.addEventListener('click', () => openSheet(row.dataset.option)));
document.querySelectorAll('[data-href]').forEach((row) => row.addEventListener('click', () => { location.href = row.dataset.href; }));
document.querySelector('#optionClose').addEventListener('click', closeSheet);
backdrop.addEventListener('click', closeSheet);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !sheet.hidden) closeSheet(); });
applyState(readState());

  return () => {
    environment.cleanup();
  };
}
