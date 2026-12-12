// Generated from the reverse-engineered settings-subpage.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface SettingsSubpageControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountSettingsSubpageController(root: HTMLElement, controllerOptions: SettingsSubpageControllerOptions): () => void {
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

const RUNTIME_ID_CONTRACT = [
  'com.shanbay.sentence:id/container_wechat',
  'com.shanbay.sentence:id/wechat_switch',
  'com.shanbay.sentence:id/container_checkin',
  'com.shanbay.sentence:id/checkin_switch',
  'com.shanbay.sentence:id/container_widget',
  'com.shanbay.sentence:id/layout_recommend_container',
  'com.shanbay.sentence:id/id_setting_switch',
  'com.shanbay.sentence:id/clean_cache_container',
  'com.shanbay.sentence:id/x5_container',
  'com.shanbay.sentence:id/x5_compat_switch',
  'com.shanbay.sentence:id/screenshot_feedback_switch',
  'com.shanbay.sentence:id/player_compat_setting_container',
  'com.shanbay.sentence:id/player_compat_switch',
  'com.shanbay.sentence:id/cellular_assist_setting_container',
  'com.shanbay.sentence:id/cellular_assist_switch',
  'com.shanbay.sentence:id/shake_switch',
  'com.shanbay.sentence:id/time_zone_container',
];
const PAGES = {
  reminder: {
    title: '\u63d0\u9192\u8bbe\u7f6e',
    evidence: 'runtime-evidence/settings-reminder-20261109.xml',
    sections: [
      { label: '\u5b66\u4e60\u63d0\u9192', rows: [
        { id: 'container_wechat', label: '\u5fae\u4fe1\u6253\u5361\u63d0\u9192', switchId: 'wechat_switch', on: false },
        { id: 'container_checkin', label: '\u7cfb\u7edf\u6253\u5361\u63d0\u9192', switchId: 'checkin_switch', on: false },
        { id: 'container_widget', label: '\u5c0f\u7ec4\u4ef6\u63d0\u9192', chevron: true },
      ] },
    ],
  },
  recommend: {
    title: '\u63a8\u8350\u8bbe\u7f6e',
    evidence: 'runtime-evidence/settings-recommend-20261109.xml',
    sections: [
      { rows: [
        { id: 'layout_recommend_container', label: '\u63a5\u6536\u4e2a\u6027\u5316\u63a8\u8350\u5185\u5bb9', switchId: 'id_setting_switch', on: false },
      ] },
      { hint: '\u5173\u95ed\u540e\uff0c\u5c06\u4e0d\u4f1a\u6839\u636e\u4f60\u7684\u5b66\u4e60\u76ee\u6807\u4e3a\u4f60\u63a8\u8350\u4e2a\u6027\u5316\u5185\u5bb9' },
    ],
  },
  other: {
    title: '\u5176\u4ed6\u8bbe\u7f6e',
    evidence: 'runtime-evidence/settings-other-20261109.xml',
    sections: [
      { rows: [
        { id: 'clean_cache_container', label: '\u6e05\u9664\u7f13\u5b58' },
        { id: 'x5_container', label: 'webview \u517c\u5bb9\u6a21\u5f0f', switchId: 'x5_compat_switch', on: false },
        { id: 'screenshot_feedback_container', label: '\u622a\u56fe\u53cd\u9988', switchId: 'screenshot_feedback_switch', on: true },
        { id: 'player_compat_setting_container', label: '\u64ad\u653e\u5668\u517c\u5bb9\u6a21\u5f0f', switchId: 'player_compat_switch', on: false },
        { id: 'cellular_assist_setting_container', label: '\u4f7f\u7528\u79fb\u52a8\u7f51\u7edc\u8f85\u52a9\u64ad\u653e', switchId: 'cellular_assist_switch', on: false },
      ] },
      { hint: '\u5f00\u542f\u65f6\uff0c\u5728Wi-Fi\u7f51\u7edc\u4e0d\u4f73\u65f6\u4f7f\u7528\u79fb\u52a8\u7f51\u7edc\u5171\u540c\u6539\u5584\u6d4f\u89c8\u4f53\u9a8c\uff0c\u4f1a\u6d88\u8017\u4e00\u5b9a\u7684\u6570\u636e\u6d41\u91cf' },
      { rows: [
        { id: 'shake_container', label: '\u6643\u52a8\u54cd\u5e94', switchId: 'shake_switch', on: true },
      ] },
      { hint: '\u5173\u95ed\u540e\uff0c\u6643\u52a8\u8bbe\u5907\u65f6\u5c06\u4e0d\u4f1a\u89e6\u53d1\u8df3\u8f6c\u6216\u4e92\u52a8' },
      { rows: [
        { id: 'time_zone_container', label: '\u65f6\u533a\u8bbe\u7f6e', info: 'Asia/Beijing', chevron: true, href: './timezone-settings.html' },
      ] },
    ],
  },
};
const params = new URLSearchParams(location.search);
const key = PAGES[params.get('page')] ? params.get('page') : 'reminder';
const page = PAGES[key];
document.title = `\u6247\u8d1d\u5355\u8bcd \u00b7 ${page.title}`;
document.querySelector('#subpageTitle').textContent = page.title;
document.querySelector('#subpageContent').dataset.evidence = page.evidence;
const toast = document.querySelector('#settingsToast');
let timer = 0;
function show(message) {
  clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = setTimeout(() => toast.classList.remove('is-visible'), 1700);
}
document.querySelector('#subpageContent').innerHTML = page.sections.map((section) => {
  const label = section.label ? `<div class="section-label">${section.label}</div>` : '';
  const rows = (section.rows || []).map((row) => {
    const tag = row.href ? 'a' : 'button';
    const href = row.href ? ` href="${row.href}"` : ' type="button"';
    return `<${tag} class="setting-row"${href} data-android-id="com.shanbay.sentence:id/${row.id}" data-row="${row.label}">
    <span class="setting-row__copy"><strong>${row.label}</strong></span>
    ${row.switchId ? `<span class="switch${row.on ? ' is-on' : ''}" data-android-id="com.shanbay.sentence:id/${row.switchId}" role="switch" aria-checked="${row.on}"></span>` : ''}
    ${row.info ? `<em data-android-id="com.shanbay.sentence:id/cur_time_zone">${row.info}</em>` : ''}
    ${row.chevron ? '<b class="chevron"><img class="native-chevron-icon" src="/apk-resources/res/drawable-xxhdpi/biz_app_sdk_icon_arrow_right.png" alt=""></b>' : ''}
  </${tag}>`;
  }).join('');
  const hint = section.hint ? `<p class="hint">${section.hint}</p>` : '';
  return label + rows + hint;
}).join('');
const OTHER_SETTINGS_KEY = 'shanbay.otherSettings.v1';
const OTHER_SETTINGS_DEFAULTS = Object.fromEntries(
  PAGES.other.sections.flatMap((section) => section.rows || [])
    .filter((row) => row.switchId)
    .map((row) => [row.switchId, row.on]),
);

function readOtherSettings() {
  try {
    return { ...OTHER_SETTINGS_DEFAULTS, ...JSON.parse(localStorage.getItem(OTHER_SETTINGS_KEY) || '{}') };
  } catch {
    return { ...OTHER_SETTINGS_DEFAULTS };
  }
}

function saveOtherSettings(settings) {
  localStorage.setItem(OTHER_SETTINGS_KEY, JSON.stringify(settings));
}

function applyOtherSettings() {
  const settings = readOtherSettings();
  document.querySelectorAll('.setting-row[data-android-id] .switch[data-android-id]').forEach((control) => {
    const id = control.dataset.androidId?.split('/').pop();
    if (!(id in settings)) return;
    control.classList.toggle('is-on', Boolean(settings[id]));
    control.setAttribute('aria-checked', String(Boolean(settings[id])));
  });
}

document.querySelectorAll('.setting-row').forEach((row) => row.addEventListener('click', () => {
  if (key !== 'other') return;
  const control = row.querySelector('.switch');
  if (!control) return;
  const next = !control.classList.contains('is-on');
  control.classList.toggle('is-on', next);
  control.setAttribute('aria-checked', String(next));
  const id = control.dataset.androidId?.split('/').pop();
  const settings = readOtherSettings();
  settings[id] = next;
  saveOtherSettings(settings);
}));

applyOtherSettings();
let reminderTimePoint = 1200;
let systemReminderTimePoint = 1320;
let systemReminderEnabled = false;
const reminderTimeSheet = document.querySelector('#reminderTimeSheet');
const reminderTimeBackdrop = document.querySelector('#reminderTimeBackdrop');
const systemReminderHour = document.querySelector('#systemReminderHour');
const systemReminderMinute = document.querySelector('#systemReminderMinute');
const saveSystemReminderTime = document.querySelector('#saveSystemReminderTime');

async function reminderApi(path, options = {}) {
  const response = await fetch(`/shanbay-api/${path}`, { cache: 'no-store', ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || `HTTP ${response.status}`);
  return data;
}

function setReminderSwitch(row, enabled) {
  const control = row?.querySelector('.switch');
  if (!control) return;
  control.classList.toggle('is-on', enabled);
  control.setAttribute('aria-checked', String(enabled));
}

function formatReminderTime(minutes) {
  const hour = String(Math.floor(Number(minutes || 0) / 60)).padStart(2, '0');
  const minute = String(Number(minutes || 0) % 60).padStart(2, '0');
  return `${hour}:${minute}`;
}

function closeSystemReminderPicker() {
  reminderTimeSheet.hidden = true;
  reminderTimeBackdrop.hidden = true;
}

function openSystemReminderPicker() {
  const total = Math.max(0, Math.min(1439, Number(systemReminderTimePoint) || 0));
  systemReminderHour.value = String(Math.floor(total / 60)).padStart(2, '0');
  systemReminderMinute.value = String(total % 60).padStart(2, '0');
  reminderTimeSheet.hidden = false;
  reminderTimeBackdrop.hidden = false;
  systemReminderHour.focus();
}

async function saveSystemReminderTimeValue() {
  const hour = Math.max(0, Math.min(23, Number(systemReminderHour.value) || 0));
  const minute = Math.max(0, Math.min(59, Number(systemReminderMinute.value) || 0));
  const nextTime = hour * 60 + minute;
  saveSystemReminderTime.disabled = true;
  try {
    const data = await reminderApi('wordsapp/user_checkin_remind/setting', {
      method: 'PUT',
      headers: { 'content-type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ remind_time: nextTime, is_open: true }),
    });
    systemReminderTimePoint = Number(data.remind_time ?? nextTime);
    systemReminderEnabled = Boolean(data.is_open);
    setReminderSwitch(document.querySelector('[data-android-id$="container_checkin"]'), systemReminderEnabled);
    renderSystemReminderTime();
    closeSystemReminderPicker();
    void 0;
  } catch {
    void 0;
  } finally {
    saveSystemReminderTime.disabled = false;
  }
}

reminderTimeBackdrop.addEventListener('click', closeSystemReminderPicker);
saveSystemReminderTime.addEventListener('click', saveSystemReminderTimeValue);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !reminderTimeSheet.hidden) closeSystemReminderPicker();
});

function renderSystemReminderTime() {
  document.querySelector('[data-system-time-row]')?.remove();
  if (!systemReminderEnabled) return;
  const systemRow = document.querySelector('[data-android-id$="container_checkin"]');
  if (!systemRow) return;
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'setting-row';
  row.dataset.systemTimeRow = 'true';
  row.innerHTML = `<span class="setting-row__copy"><strong>提醒时间</strong></span><em>${formatReminderTime(systemReminderTimePoint)}</em><b class="chevron"><img class="native-chevron-icon" src="/apk-resources/res/drawable-xxhdpi/biz_app_sdk_icon_arrow_right.png" alt=""></b>`;
  row.addEventListener('click', openSystemReminderPicker);
  systemRow.insertAdjacentElement('afterend', row);
}

async function hydrateReminderRuntime() {
  if (key !== 'reminder') return;
  try {
    const [wechat, system] = await Promise.all([
      reminderApi('uc/checkin/wechat_remind'),
      reminderApi('wordsapp/user_checkin_remind/setting'),
    ]);
    reminderTimePoint = Number(wechat.time_point || reminderTimePoint);
    systemReminderTimePoint = Number(system.remind_time || systemReminderTimePoint);
    systemReminderEnabled = Boolean(system.is_open);
    setReminderSwitch(document.querySelector('[data-android-id$="container_wechat"]'), Boolean(wechat.is_enable));
    setReminderSwitch(document.querySelector('[data-android-id$="container_checkin"]'), systemReminderEnabled);
    renderSystemReminderTime();
    ShanbayApi.markSource('api');
  } catch {
    ShanbayApi.markSource('unavailable', { reason: 'settings reminder' });
    void 0;
  }
}

document.querySelector('#subpageContent').addEventListener('click', async (event) => {
  if (key !== 'reminder') return;
  const row = event.target.closest('.setting-row');
  if (!row) return;
  if (row.dataset.androidId?.endsWith('container_wechat')) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const next = row.querySelector('.switch')?.getAttribute('aria-checked') !== 'true';
    try {
      const body = next
        ? { time_point: reminderTimePoint, is_enable: true }
        : { is_enable: false };
      const data = await reminderApi('uc/checkin/wechat_remind', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(body),
      });
      reminderTimePoint = Number(data.time_point || reminderTimePoint);
      setReminderSwitch(row, Boolean(data.is_enable));
    } catch {
      void 0;
    }
  } else if (row.dataset.androidId?.endsWith('container_checkin')) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const next = row.querySelector('.switch')?.getAttribute('aria-checked') !== 'true';
    try {
      const data = await reminderApi('wordsapp/user_checkin_remind/setting', {
        method: 'PUT',
        headers: { 'content-type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ remind_time: systemReminderTimePoint, is_open: next }),
      });
      systemReminderTimePoint = Number(data.remind_time || systemReminderTimePoint);
      systemReminderEnabled = Boolean(data.is_open);
      setReminderSwitch(row, systemReminderEnabled);
      renderSystemReminderTime();
    } catch {
      void 0;
    }
  }
}, true);

hydrateReminderRuntime();
async function hydrateRecommendRuntime() {
  if (key !== 'recommend') return;
  try {
    const setting = await reminderApi('lune/personal_setting');
    const row = document.querySelector('[data-android-id$="layout_recommend_container"]');
    const control = row?.querySelector('.switch');
    if (control) {
      control.classList.toggle('is-on', Boolean(setting.recommend_option));
      control.setAttribute('aria-checked', String(Boolean(setting.recommend_option)));
    }
    ShanbayApi.markSource('api');
  } catch {
    ShanbayApi.markSource('unavailable', { reason: 'settings recommend' });
    void 0;
  }
}

document.querySelector('#subpageContent').addEventListener('click', async (event) => {
  if (key !== 'recommend') return;
  const row = event.target.closest('.setting-row');
  if (!row?.dataset.androidId?.endsWith('layout_recommend_container')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const control = row.querySelector('.switch');
  const next = control?.getAttribute('aria-checked') !== 'true';
  try {
    await reminderApi('lune/personal_setting', {
      method: 'PUT',
      headers: { 'content-type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ recommend_option: next }),
    });
    control.classList.toggle('is-on', next);
    control.setAttribute('aria-checked', String(next));
  } catch {
    void 0;
  }
}, true);

hydrateRecommendRuntime();


  return () => {
    environment.cleanup();
  };
}
