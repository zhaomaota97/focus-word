// Generated from the reverse-engineered book-task-v3.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface BookTaskV3ControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountBookTaskV3Controller(root: HTMLElement, controllerOptions: BookTaskV3ControllerOptions): () => void {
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

const els = {
  cover: document.querySelector('#bookCover'),
  name: document.querySelector('#bookName'),
  description: document.querySelector('#bookDescription'),
  extWrapper: document.querySelector('#bookExtWrapper'),
  ext: document.querySelector('#bookExt'),
  count: document.querySelector('#bookCount'),
  preview: document.querySelector('#previewBook'),
  simpleTip: document.querySelector('#simpleBookTip'),
  taskTitle: document.querySelector('#taskTitle'),
  finishDate: document.querySelector('#finishDate'),
  accelerationDays: document.querySelector('#accelerationDays'),
  skipWords: document.querySelector('#skipWords'),
  picker: document.querySelector('#taskPickerView'),
  ratioCard: document.querySelector('#ratioCard'),
  ratioChoices: document.querySelector('#ratioChoices'),
  ratioTip: document.querySelector('#ratioTip'),
  pgModeRow: document.querySelector('#pgModeRow'),
  pgModeCheckbox: document.querySelector('#pgModeCheckbox'),
  pgModeTip: document.querySelector('#pgModeTip'),
  pgModeDialog: document.querySelector('#pgModeDialog'),
  pgModeBackdrop: document.querySelector('#pgModeBackdrop'),
  pgModeClose: document.querySelector('#pgModeClose'),
  save: document.querySelector('#saveTask'),
  toast: document.querySelector('#planToast'),
  scroll: document.querySelector('#planScroll'),
};
const PG_MODE_TAGS = new Set(['bbohes', 'zkvse', 'ksxwl']);
const SIMPLE_BOOK_IDS = new Set(['bvdgyu', 'btntol']);
const requestedBookId = new URLSearchParams(location.search).get('book') || '';
let currentBook = null;
let book = null;
let ratioGroups = [];
let activeRatio = null;
let tasks = [];
let selectedIndex = 0;
let anchorDate = todayIso();
let saveBusy = false;
let toastTimer = 0;
let pgModeStored = false;
let pgModeSupported = false;

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function formatDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '--';
  return `${date.getUTCFullYear()}年${String(date.getUTCMonth() + 1).padStart(2, '0')}月${String(date.getUTCDate()).padStart(2, '0')}日`;
}

function finishDateAfter(days) {
  const base = parseDate(anchorDate);
  if (!base || !Number.isFinite(days)) return '--';
  return formatDate(new Date(base.getTime() + Math.max(0, days) * 86400000));
}

function show(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2200);
}

function setText(node, value) {
  node.textContent = value === undefined || value === null || value === '' ? '--' : String(value);
}

function pgModeStorageKey() {
  return `key_pg_mode_ab_test${currentBook?.user_id || currentBook?.user?.id || ''}`;
}

function readPgMode() {
  try { return localStorage.getItem(pgModeStorageKey()) === 'new'; } catch { return false; }
}

function persistPgMode() {
  try { localStorage.setItem(pgModeStorageKey(), 'new'); } catch {}
}

async function loadRequestedBook() {
  if (!requestedBookId) return ShanbayApi.get('/wordsapp/user_material_books/current');
  try {
    return await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(requestedBookId)}`);
  } catch (error) {
    if (error.status !== 404) throw error;
  }
  const materialBook = await ShanbayApi.get(`/wordsapp/material_books/${encodeURIComponent(requestedBookId)}`);
  return {
    materialbook: { ...materialBook, id: materialBook.id || requestedBookId },
    materialbook_id: requestedBookId,
    status: 0,
    finished_count: 0,
    learning_task_id: '',
    user_book_missing: true,
  };
}

function renderBook() {
  if (book.icon_url) els.cover.src = book.icon_url;
  setText(els.name, book.name);
  setText(els.description, book.description);
  setText(els.ext, book.ext_example_name);
  setText(els.count, book.total_count ? `${book.total_count}词` : '--');
  els.extWrapper.hidden = !book.use_ext_example;
  els.simpleTip.hidden = !SIMPLE_BOOK_IDS.has(String(book.id || ''));
  els.preview.href = `./book.html?book_id=${encodeURIComponent(book.id || '')}`;
}

function taskPlan(task) {
  const newWords = Number(task.new_count || 0);
  const reviewWords = Number(task.review_count || 0);
  const total = Number(book?.total_count || 0);
  const finished = Number(currentBook?.finished_count ?? currentBook?.finish_count ?? 0);
  return {
    raw: task,
    id: String(task.id || ''),
    newWords,
    reviewWords,
    days: newWords > 0 ? Math.ceil(Math.max(0, total - finished) / newWords) : null,
  };
}

function currentModeIsNew() {
  return Number(currentBook?.status ?? 0) === 0;
}

function renderRatioChoices() {
  const supported = ratioGroups.filter((ratio) => ['1:1', '1:2', '1:3', '1:4'].includes(ratio.ratio));
  els.ratioChoices.replaceChildren(...supported.map((ratio) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `ratio-choice${ratio === activeRatio ? ' is-selected' : ''}`;
    button.textContent = ratio.ratio;
    button.dataset.ratio = ratio.ratio;
    button.addEventListener('click', () => selectRatio(ratio));
    return button;
  }));
}

function ratioTipText(ratio) {
  return ({
    '1:1': '复习量过少，只适合想要快速刷词的同学',
    '1:2': '轻松复习，适合记忆较好的同学',
    '1:3': '（初始默认比例）中等复习强度，适合大多数人',
    '1:4': '适合词书较难、想加强复习的同学（打卡后点击再来一组，可继续提高复习比例）',
  })[ratio] || '';
}

function renderPlan() {
  const current = tasks[selectedIndex] || tasks[0];
  const newMode = currentModeIsNew();
  els.taskTitle.textContent = newMode ? '每日新词' : '每日复习';
  els.ratioCard.hidden = !newMode;
  els.picker.classList.toggle('is-review', !newMode);
  els.picker.replaceChildren(...tasks.map((task, index) => {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = `task-choice${index === selectedIndex ? ' is-selected' : ''}${newMode ? '' : ' is-review'}`;
    choice.setAttribute('role', 'radio');
    choice.setAttribute('aria-checked', String(index === selectedIndex));
    choice.dataset.taskId = task.id;
    const line = document.createElement('span');
    line.className = 'task-choice__line';
    if (newMode) {
      line.append(label('新词'), value(task.newWords), label('需要'), value(task.days), unit('天'));
    } else {
      line.append(label('复习'), value(task.reviewWords));
    }
    choice.append(line);
    choice.addEventListener('click', () => {
      selectedIndex = index;
      renderPlan();
    });
    return choice;
  }));
  setText(els.finishDate, current?.days ? finishDateAfter(current.days) : '--');
  setText(els.ratioTip, ratioTipText(activeRatio?.ratio));

  // With the captured -1 easy-word default, V3 hides both the skip label and acceleration view.
  els.skipWords.hidden = true;
  els.accelerationDays.hidden = true;
}

function label(text) {
  const node = document.createElement('span');
  node.textContent = text;
  return node;
}

function value(text) {
  const node = document.createElement('b');
  node.textContent = text === null || text === undefined ? '--' : String(text);
  return node;
}

function unit(text) {
  const node = document.createElement('em');
  node.textContent = text;
  return node;
}

function selectRatio(ratio) {
  if (!ratio) return;
  activeRatio = ratio;
  const preferred = String(currentBook?.learning_task_id || currentBook?.learningTaskId || '');
  const fallbackId = String(ratio.default_learning_task_id || ratio.defaultLearningTaskId || '');
  const source = (ratio.learning_tasks || ratio.learningTasks || []).map(taskPlan);
  tasks = source.filter((task) => task.newWords >= 0);
  const preferredIndex = tasks.findIndex((task) => task.id === preferred);
  const fallbackIndex = tasks.findIndex((task) => task.id === fallbackId);
  selectedIndex = preferredIndex >= 0 ? preferredIndex : (fallbackIndex >= 0 ? fallbackIndex : 0);
  renderRatioChoices();
  renderPlan();
}

function renderPgMode() {
  els.pgModeRow.hidden = !pgModeSupported;
  els.pgModeCheckbox.checked = pgModeStored;
}

async function hydrate() {
  ShanbayApi.markSource('loading');
  try {
    currentBook = await loadRequestedBook();
    book = currentBook?.materialbook || {};
    const bookId = currentBook?.materialbook_id || book.id;
    if (!bookId) throw new Error('当前词书缺少 id');
    const status = Number(currentBook?.status ?? 0);
    const [statuses, taskData, ratioData] = await Promise.all([
      ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/statuses`).catch(() => null),
      ShanbayApi.get('/wordsapp/material_book_learning_tasks', { umbook_status: status }),
      ShanbayApi.get('/wordsapp/material_book_learning_tasks/ratios', { umbook_status: status }),
    ]);
    anchorDate = parseDate(statuses?.date) ? statuses.date : todayIso();
    ratioGroups = Array.isArray(ratioData?.ratios) ? ratioData.ratios : [];
    if (!ratioGroups.length) throw new Error('学习任务比例为空');
    const currentTaskId = String(currentBook?.learning_task_id || currentBook?.learningTaskId || taskData?.default_learning_task_id || '');
    const ratio = ratioGroups.find((item) => (item.learning_tasks || item.learningTasks || []).some((task) => String(task.id) === currentTaskId))
      || ratioGroups.find((item) => item.ratio === ratioData?.default_ratio)
      || ratioGroups[0];
    const tagIds = book.tag_ids || book.tagIds || [];
    pgModeSupported = tagIds.some((tag) => PG_MODE_TAGS.has(String(tag)));
    pgModeStored = readPgMode();
    renderBook();
    renderPgMode();
    selectRatio(ratio);
    requestAnimationFrame(() => els.picker.scrollIntoView({ block: 'center' }));
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    els.save.disabled = true;
    show('设置失败，请稍后重试');
  }
}

els.pgModeTip.addEventListener('click', (event) => {
  event.preventDefault();
  event.stopPropagation();
  els.pgModeDialog.hidden = false;
});
els.pgModeBackdrop.addEventListener('click', () => { els.pgModeDialog.hidden = true; });
els.pgModeClose.addEventListener('click', () => { els.pgModeDialog.hidden = true; });
els.pgModeCheckbox.addEventListener('change', () => {
  pgModeStored = els.pgModeCheckbox.checked;
});

els.save.addEventListener('click', async () => {
  const task = tasks[selectedIndex];
  const bookId = currentBook?.materialbook_id || book?.id;
  if (!task?.id || !bookId || saveBusy) return;
  saveBusy = true;
  els.save.disabled = true;
  try {
    const body = {
      learning_task_id: task.id,
      enable_unit_learning: false,
      is_set_kaoyan_mode: pgModeStored,
    };
    if (currentBook?.user_book_missing) {
      await ShanbayApi.request('/wordsapp/user_material_books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({
          materialbook_id: bookId,
          learning_task_id: task.id,
          enable_unit_learning: false,
          is_set_kaoyan_mode: pgModeStored,
        }),
      });
    } else {
      await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(body),
      });
    }
    if (pgModeSupported && els.pgModeCheckbox.checked) persistPgMode();
    void 0;
    setTimeout(() => { location.href = './book-plan.html'; }, 300);
  } catch (error) {
    void 0;
  } finally {
    saveBusy = false;
    els.save.disabled = false;
  }
});

hydrate();
  return () => {
    environment.cleanup();
  };
}
