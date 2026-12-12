// Generated from the reverse-engineered checkin.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface CheckinControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountCheckinController(root: HTMLElement, controllerOptions: CheckinControllerOptions): () => void {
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

const taskList = document.querySelector('#taskList');
const checkinButton = document.querySelector('#checkinButton');
const weekRange = document.querySelector('#weekRange');
const weekRow = document.querySelector('#weekRow');
const taskStatus = document.querySelector('#checkinTaskStatus');
const rewardBanner = document.querySelector('#checkinRewardBanner');

async function api(path) {
  const response = await fetch(`/shanbay-api/${path}`);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

function isoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function weekBounds(now = new Date()) {
  const monday = new Date(now);
  const offset = (now.getDay() + 6) % 7;
  monday.setDate(now.getDate() - offset);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { monday, sunday };
}

function renderWeek(payload, now = new Date()) {
  if (!weekRow || !weekRange) return;
  const { monday, sunday } = weekBounds(now);
  const logs = new Map((payload?.logs || []).map((log) => [log.date, log]));
  const dayLabels = ['\u4e00', '\u4e8c', '\u4e09', '\u56db', '\u4e94', '\u516d', '\u65e5'];
  const fmt = (date) => `${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
  weekRange.textContent = `${fmt(monday)} - ${fmt(sunday)}`;
  weekRow.replaceChildren();
  for (let index = 0; index < 7; index += 1) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const key = isoDate(date);
    const log = logs.get(key);
    const isToday = key === isoDate(now);
    const item = document.createElement('div');
    const label = document.createElement('span');
    label.textContent = dayLabels[index];
    const mark = document.createElement('i');
    mark.className = `${log ? 'done' : ''}${isToday ? ' today' : ''}`.trim();
    mark.hidden = !log;
    const day = document.createElement('small');
    day.textContent = String(date.getDate()).padStart(2, '0');
    item.append(label, mark, day);
    item.dataset.date = key;
    weekRow.append(item);
  }
}

function renderTasks(tasks) {
  taskList.replaceChildren(...tasks.filter((task) => task.display).map((task) => {
    const row = document.createElement('div');
    const name = document.createElement('span');
    name.textContent = task.name;
    const count = document.createElement('b');
    count.textContent = task.num ? `${task.num}${task.unit || ''}` : '0';
    const status = document.createElement('em');
    const done = task.finish_status === 'FINISHED';
    status.className = done ? 'done' : '';
    status.textContent = done ? '\u5df2\u5b8c\u6210' : '\u672a\u5b8c\u6210';
    row.append(name, count, status);
    return row;
  }));
}

async function loadCheckin() {
  document.querySelector('#checkinDays').textContent = '--';
  document.querySelector('#continuousDays').textContent = '--';
  weekRange.textContent = '--';
  weekRow.replaceChildren();
  taskList.innerHTML = '<p>\u6b63\u5728\u8bfb\u53d6\u6253\u5361\u6570\u636e\u2026</p>';
  try {
    const now = new Date();
    const { monday, sunday } = weekBounds(now);
    const [checkin, continuous] = await Promise.all([
      api('uc/checkin'),
      api('wordsutils/continuous_checkin'),
    ]);
    const calendar = await api(`uc/checkin/calendar/dates?start_date=${isoDate(monday)}&end_date=${isoDate(sunday)}`).catch(() => null);
    document.querySelector('#checkinDays').textContent = checkin.checkin_days_num ?? '--';
    document.querySelector('#continuousDays').textContent = continuous.continuous_checkin_days ?? '--';
    renderTasks(checkin.tasks || []);
    const tasks = (checkin.tasks || []).filter((task) => task.display);
    const allFinished = tasks.length > 0 && tasks.every((task) => task.finish_status === 'FINISHED');
    taskStatus.textContent = allFinished ? '已完成打卡' : '未完成';
    rewardBanner.hidden = Number(continuous.continuous_checkin_days || 0) < 7;
    renderWeek(calendar, now);
    const checked = checkin.status === 'HAVE_CHECKIN';
    checkinButton.disabled = checked;
    checkinButton.textContent = checked ? '\u4eca\u65e5\u5df2\u6253\u5361' : '\u6253\u5361';
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.message });
    checkinButton.disabled = true;
    checkinButton.textContent = `\u6253\u5361\u63a5\u53e3\u5931\u8d25\uff1a${error.message}`;
    taskList.innerHTML = `<p>\u6253\u5361\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</p>`;
  }
}

async function submitCheckin() {
  if (checkinButton.disabled) return;
  checkinButton.disabled = true;
  checkinButton.textContent = '\u6253\u5361\u4e2d\u2026';
  try {
    const response = await fetch('/shanbay-api/uc/checkin/logs', { method: 'POST' });
    if (!response.ok) throw new Error(String(response.status));
    await loadCheckin();
    checkinButton.disabled = true;
    checkinButton.textContent = '\u4eca\u65e5\u5df2\u6253\u5361';
  } catch (error) {
    try {
      const status = await api('uc/checkin/status');
      if (status.status === 'HAVE_CHECKIN') {
        checkinButton.textContent = '\u4eca\u65e5\u5df2\u6253\u5361';
        ShanbayApi.markSource('api');
        return;
      }
    } catch {}
    checkinButton.disabled = false;
    checkinButton.textContent = `\u6253\u5361\u5931\u8d25\uff1a${error.message}`;
  }
}

checkinButton.addEventListener('click', submitCheckin);
loadCheckin();

  return () => {
    environment.cleanup();
  };
}
