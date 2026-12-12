// Generated from the reverse-engineered timezone-settings.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface TimezoneSettingsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountTimezoneSettingsController(root: HTMLElement, controllerOptions: TimezoneSettingsControllerOptions): () => void {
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

const toast = document.querySelector('#timezoneToast');
const timezoneLabel = document.querySelector('[data-android-id="com.shanbay.sentence:id/time_zone_label"]');
const dialog = document.querySelector('#timezoneDialog');
const dialogMessage = document.querySelector('#timezoneMessage');
const dialogCancel = document.querySelector('#timezoneCancel');
const dialogConfirm = document.querySelector('#timezoneConfirm');
const warningDialog = document.querySelector('#timezoneWarningDialog');
const warningText = document.querySelector('#timezoneWarningText');
let toastTimer = 0;
let serverTimezone = '';
let pendingTimezone = '';
let warningBypassed = false;

function show(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function displayTimezone(timezone) {
  const aliases = ['Asia/Hong_Kong', 'Asia/Macao', 'Asia/Macau', 'Asia/Taipei', 'Asia/Shanghai', 'CTT']
    .map((value) => value.toLowerCase());
  return aliases.includes(String(timezone || '').toLowerCase()) ? 'Asia/Beijing' : (timezone || '--');
}

function systemTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

function closeDialogs() {
  dialog.hidden = true;
  warningDialog.hidden = true;
  pendingTimezone = '';
}

function openTimezonePrompt() {
  const localTimezone = systemTimezone();
  if (!localTimezone) {
    void 0;
    return;
  }
  const differs = localTimezone !== serverTimezone;
  pendingTimezone = differs ? localTimezone : '';
  const display = displayTimezone(differs ? localTimezone : serverTimezone);
  dialogMessage.textContent = differs
    ? `你当前所处时区为：${display}，是否需要切换`
    : `你当前所处时区为：${display}，不需要修改哦`;
  dialogCancel.hidden = !differs;
  dialog.hidden = false;
}

function openCheckinWarning() {
  warningText.textContent = `在 ${displayTimezone(serverTimezone)} 时区下你还未打卡， 更改时区后可能导致你的阅读计划，听力计划，同桌等要求连续打卡的计划全部失败。`;
  warningDialog.hidden = false;
}

async function loadTimezone() {
  ShanbayApi.markSource('loading');
  try {
    const payload = await ShanbayApi.get('/uc/timezone');
    serverTimezone = payload?.timezone || '';
    timezoneLabel.textContent = displayTimezone(serverTimezone);
    ShanbayApi.markSource('api');
  } catch (error) {
    serverTimezone = '';
    timezoneLabel.textContent = '--';
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    void 0;
  }
}

async function saveTimezone(timezone) {
  dialogConfirm.disabled = true;
  try {
    const payload = await ShanbayApi.put('/uc/timezone', { timezone });
    serverTimezone = payload?.timezone || timezone;
    timezoneLabel.textContent = displayTimezone(serverTimezone);
    closeDialogs();
    ShanbayApi.markSource('api');
  } catch (error) {
    void 0;
  } finally {
    dialogConfirm.disabled = false;
  }
}

async function requestTimezoneChange() {
  if (warningDialog.hidden === false || dialog.hidden === false) return;
  try {
    const status = await ShanbayApi.get('/uc/checkin/status');
    if (status?.status !== 'HAVE_CHECKIN' && !warningBypassed) {
      openCheckinWarning();
      return;
    }
  } catch (error) {
    void 0;
    return;
  }
  openTimezonePrompt();
}

document.querySelector('.timezone-row').addEventListener('click', requestTimezoneChange);
document.querySelector('#timezoneWarningContinue').addEventListener('click', () => {
  warningBypassed = true;
  warningDialog.hidden = true;
  openTimezonePrompt();
});
document.querySelector('#timezoneWarningCheckin').addEventListener('click', () => {
  warningDialog.hidden = true;
  window.location.href = './checkin.html';
});
dialogConfirm.addEventListener('click', () => {
  if (pendingTimezone) void saveTimezone(pendingTimezone);
  else closeDialogs();
});
dialogCancel.addEventListener('click', closeDialogs);
void loadTimezone();

  return () => {
    environment.cleanup();
  };
}
