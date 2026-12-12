// Generated from the reverse-engineered book-task.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface BookTaskControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountBookTaskController(root: HTMLElement, controllerOptions: BookTaskControllerOptions): () => void {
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

const list = document.querySelector('#pickerList');
const bookCover = document.querySelector('[data-android-id$="iv_book"]');
const bookName = document.querySelector('[data-android-id$="tv_name"]');
const bookDescription = document.querySelector('[data-android-id$="tv_desc"]');
const bookExt = document.querySelector('[data-android-id$="tv_ext"]');
const bookCount = document.querySelector('[data-android-id$="tv_count"]');
const finishDate = document.querySelector('[data-android-id$="tv_finish_date"]');
const finishTask = document.querySelector('#finishTask');
const planLabel = document.querySelector('[data-android-id="com.shanbay.sentence:id/layout_plan_label"]');
const planModeTabs = document.querySelector('#planModeTabs');
const planModeButtons = [...document.querySelectorAll('[data-plan-mode]')];
const ratioRow = document.querySelector('.ratio-row');
const pickerView = document.querySelector('.picker-view');
const unitLearningInfo = document.querySelector('#unitLearningInfo');
const unitReviewCount = document.querySelector('#unitReviewCount');
const pgModeRow = document.querySelector('#pgModeRow');
const pgModeCheckbox = document.querySelector('#pgModeCheckbox');
const pgModeTip = document.querySelector('#pgModeTip');
const pgModeDialog = document.querySelector('#pgModeDialog');
const pgModeBackdrop = document.querySelector('#pgModeBackdrop');
const pgModeClose = document.querySelector('#pgModeClose');
const toast = document.querySelector('#taskToast');
const ratioPopup = document.querySelector('#ratioPopup');
const ratioSelectText = document.querySelector('[data-android-id$="tv_ratio_select"]');
let selected = 0;
let plans = [];
let ratioGroups = [];
let activeRatio = null;
let currentBook = null;
let currentBookId = '';
let currentTaskId = '';
let timer = 0;
let anchorDate = '';
let saveBusy = false;
let supportsUnitLearning = false;
let unitLearningMode = false;
let unitLearningReviewCount = 0;
let pgModeSupported = false;
let pgModeStored = false;
const PG_MODE_TAGS = new Set(['bbohes', 'zkvse', 'ksxwl']);
const requestedBookId = new URLSearchParams(location.search).get('book') || '';

function show(message) {
  clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

function setText(node, value) {
  if (node) node.textContent = value === undefined || value === null || value === '' ? '--' : String(value);
}

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '--';
  return `${date.getUTCFullYear()}\u5e74${String(date.getUTCMonth() + 1).padStart(2, '0')}\u6708${String(date.getUTCDate()).padStart(2, '0')}\u65e5`;
}

function finishDateAfter(days) {
  const base = parseDate(anchorDate);
  if (!base || !Number.isFinite(days) || days < 0) return '--';
  return formatDate(new Date(base.getTime() + days * 86400000));
}

function renderBook(book) {
  if (!book) return;
  if (book.icon_url) bookCover.src = book.icon_url;
  setText(bookName, book.name);
  setText(bookDescription, book.description);
  setText(bookExt, book.ext_example_name);
  const total = Number(book.total_count);
  setText(bookCount, Number.isFinite(total) && total > 0 ? `${total}\u8bcd` : '--');
}

function pgModeStorageKey() {
  return `key_pg_mode_ab_test${currentBook?.user_id || currentBook?.userId || ''}`;
}

function readPgMode() {
  try {
    return localStorage.getItem(pgModeStorageKey()) === 'new';
  } catch {
    return false;
  }
}

function persistPgMode() {
  try {
    localStorage.setItem(pgModeStorageKey(), 'new');
  } catch {
    // Native preference persistence is best-effort in restricted hosts.
  }
}

function renderPgMode() {
  if (pgModeRow) pgModeRow.hidden = !pgModeSupported;
  if (pgModeCheckbox) pgModeCheckbox.checked = pgModeStored;
}

function closePgModeDialog() {
  if (pgModeDialog) pgModeDialog.hidden = true;
}

function renderPlanMode() {
  if (planModeTabs) planModeTabs.hidden = !supportsUnitLearning;
  if (planLabel) planLabel.hidden = supportsUnitLearning;
  if (ratioRow) ratioRow.hidden = supportsUnitLearning && unitLearningMode;
  if (pickerView) pickerView.hidden = supportsUnitLearning && unitLearningMode;
  if (unitLearningInfo) unitLearningInfo.hidden = !supportsUnitLearning || !unitLearningMode;
  if (unitReviewCount) unitReviewCount.textContent = String(unitLearningReviewCount || 0);
  renderPgMode();
  planModeButtons.forEach((button) => {
    const selected = button.dataset.planMode === (unitLearningMode ? 'unit' : 'plan');
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function renderRatioMenu() {
  ratioPopup.replaceChildren(...ratioGroups.map((ratio) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.ratio = ratio.ratio || '';
    button.classList.toggle('is-selected', ratio === activeRatio);
    const label = document.createElement('b');
    label.textContent = ratio.ratio || '--';
    const description = document.createElement('span');
    description.textContent = ratio.description || '';
    button.append(label, description);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      setActiveRatio(ratio);
      ratioPopup.hidden = true;
    });
    return button;
  }));
}

function renderPlans() {
  list.replaceChildren();
  if (!plans.length) {
    const empty = document.createElement('div');
    empty.className = 'picker-empty';
    empty.textContent = '\u52a0\u8f7d\u5931\u8d25\uff0c\u8bf7\u70b9\u51fb\u91cd\u65b0\u52a0\u8f7d';
    list.append(empty);
    setText(finishDate, '--');
    finishTask.disabled = true;
    return;
  }
  plans.forEach((plan, index) => {
    const row = document.createElement('button');
    row.className = `picker-row${index === selected ? ' is-selected' : ''}`;
    row.type = 'button';
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', String(index === selected));
    row.dataset.index = String(index);
    row.dataset.taskId = plan.id;

    const newLabel = document.createElement('span');
    newLabel.textContent = '\u65b0\u8bcd';
    const newValue = document.createElement('b');
    newValue.dataset.androidId = 'com.shanbay.sentence:id/new_words';
    newValue.textContent = String(plan.newWords);
    const reviewLabel = document.createElement('span');
    reviewLabel.textContent = '\u590d\u4e60';
    const reviewValue = document.createElement('b');
    reviewValue.dataset.androidId = 'com.shanbay.sentence:id/review_words';
    reviewValue.textContent = String(plan.reviewWords);
    const needLabel = document.createElement('span');
    needLabel.textContent = '\u9700\u8981';
    const daysValue = document.createElement('b');
    daysValue.dataset.androidId = 'com.shanbay.sentence:id/days';
    daysValue.textContent = String(plan.days);
    const dayLabel = document.createElement('small');
    dayLabel.textContent = '\u5929';
    row.append(newLabel, newValue, reviewLabel, reviewValue, needLabel, daysValue, dayLabel);
    row.addEventListener('click', () => {
      selected = index;
      setText(finishDate, finishDateAfter(plan.days));
      renderPlans();
    });
    list.append(row);
  });
  setText(finishDate, finishDateAfter(plans[selected]?.days));
  finishTask.disabled = saveBusy;
}

function taskPlan(task, remaining) {
  const newWords = Number(task.new_count || 0);
  const reviewWords = Number(task.review_count || 0);
  return {
    id: task.id || '',
    newWords,
    reviewWords,
    days: newWords > 0 ? Math.ceil(remaining / newWords) : null,
  };
}

function setActiveRatio(ratio, preferredTaskId = '') {
  if (!ratio) return;
  activeRatio = ratio;
  const total = Number(currentBook?.materialbook?.total_count ?? currentBook?.total_count);
  const finished = Number(currentBook?.finished_count ?? currentBook?.finish_count);
  const remaining = Math.max(0, (Number.isFinite(total) ? total : 0) - (Number.isFinite(finished) ? finished : 0));
  plans = (ratio.learning_tasks || []).slice(0, 3).map((task) => taskPlan(task, remaining));
  const preferredIndex = plans.findIndex((plan) => plan.id === preferredTaskId);
  const defaultIndex = plans.findIndex((plan) => plan.id === ratio.default_learning_task_id);
  selected = preferredIndex >= 0 ? preferredIndex : (defaultIndex >= 0 ? defaultIndex : 0);
  setText(ratioSelectText, ratio.ratio || '--');
  renderRatioMenu();
  renderPlans();
}

function resetData() {
  bookCover.removeAttribute('src');
  setText(bookName, '--');
  setText(bookDescription, '--');
  setText(bookExt, '--');
  setText(bookCount, '--');
  setText(ratioSelectText, '--');
  setText(finishDate, '--');
  plans = [];
  ratioGroups = [];
  activeRatio = null;
  supportsUnitLearning = false;
  unitLearningMode = false;
  unitLearningReviewCount = 0;
  pgModeSupported = false;
  pgModeStored = false;
  renderRatioMenu();
  renderPlans();
  renderPlanMode();
  renderPlanMode();
}

async function loadRequestedBook() {
  if (!requestedBookId) return ShanbayApi.get('/wordsapp/user_material_books/current');
  try {
    return await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(requestedBookId)}`);
  } catch (error) {
    if (error.status !== 404) throw error;
  }
  const book = await ShanbayApi.get(`/wordsapp/material_books/${encodeURIComponent(requestedBookId)}`);
  return {
    materialbook: { ...book, id: book.id || requestedBookId },
    materialbook_id: requestedBookId,
    status: 0,
    finished_count: 0,
    learning_task_id: '',
    user_book_missing: true,
  };
}

async function hydrateLive() {
  ShanbayApi.markSource('loading');
  resetData();
  try {
    currentBook = await loadRequestedBook();
    const book = currentBook?.materialbook || {};
    currentBookId = currentBook?.materialbook_id || book.id;
    if (!currentBookId) throw new Error('\u5f53\u524d\u8bcd\u4e66\u7f3a\u5c11 id');
    const umbookStatus = Number(currentBook?.status ?? 0);
    const statuses = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/statuses`).catch(() => null);
    const [taskData, ratioData, unitLearning] = await Promise.all([
      ShanbayApi.get('/wordsapp/material_book_learning_tasks', { umbook_status: umbookStatus }),
      ShanbayApi.get('/wordsapp/material_book_learning_tasks/ratios', { umbook_status: umbookStatus }),
      ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/unit_learning`).catch(() => null),
    ]);
    supportsUnitLearning = Boolean(unitLearning?.supports_unit_learning ?? unitLearning?.supportsUnitLearning);
    unitLearningMode = false;
    unitLearningReviewCount = Number(unitLearning?.review_count ?? unitLearning?.reviewCount ?? 0);
    const tagIds = book.tag_ids || book.tagIds || [];
    pgModeSupported = tagIds.some((tag) => PG_MODE_TAGS.has(String(tag)));
    pgModeStored = readPgMode();
    currentTaskId = String(currentBook?.learning_task_id || taskData?.default_learning_task_id || '');
    ratioGroups = Array.isArray(ratioData?.ratios) ? ratioData.ratios : [];
    if (!ratioGroups.length) throw new Error('\u5b66\u4e60\u4efb\u52a1\u6bd4\u4f8b\u4e3a\u7a7a');
    const ratio = ratioGroups.find((item) => (item.learning_tasks || []).some((task) => task.id === currentTaskId))
      || ratioGroups.find((item) => item.ratio === ratioData?.default_ratio)
      || ratioGroups[0];
    anchorDate = parseDate(statuses?.date) ? statuses.date : todayIso();
    renderBook(book);
    setActiveRatio(ratio, currentTaskId);
    renderPlanMode();
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    resetData();
    void 0;
  }
}

function selectedTask() {
  return plans[selected] || null;
}

ratioPopup.addEventListener('click', (event) => event.stopPropagation());
pgModeTip?.addEventListener('click', (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (pgModeDialog) pgModeDialog.hidden = false;
});
pgModeBackdrop?.addEventListener('click', closePgModeDialog);
pgModeClose?.addEventListener('click', closePgModeDialog);
planModeButtons.forEach((button) => button.addEventListener('click', () => {
  unitLearningMode = button.dataset.planMode === 'unit';
  renderPlanMode();
}));
[document.querySelector('#ratioSelect'), document.querySelector('#ratioAdjust')].forEach((button) => {
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    ratioPopup.hidden = !ratioPopup.hidden;
  });
});
document.addEventListener('click', (event) => {
  if (!ratioPopup.hidden && !ratioPopup.contains(event.target)) ratioPopup.hidden = true;
});
finishTask.addEventListener('click', async () => {
  const task = selectedTask();
  if (!task?.id || !currentBookId || saveBusy) return;
  saveBusy = true;
  finishTask.disabled = true;
  try {
    const body = {
      learning_task_id: task.id,
      enable_unit_learning: unitLearningMode,
      is_set_kaoyan_mode: pgModeStored,
    };
    if (currentBook?.user_book_missing) {
      const createBody = {
        materialbook_id: currentBookId,
        learning_task_id: task.id,
        enable_unit_learning: body.enable_unit_learning,
        is_set_kaoyan_mode: body.is_set_kaoyan_mode,
      };
      await ShanbayApi.request('/wordsapp/user_material_books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(createBody),
      });
      await ShanbayApi.put('/wordsapp/user_material_books/current', { materialbook_id: currentBookId });
      void 0;
      window.setTimeout(() => { location.href = './book-plan.html'; }, 300);
      return;
    }
    await ShanbayApi.put(`/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}`, body);
    currentTaskId = task.id;
    currentBook.learning_task_id = task.id;
    currentBook.new_count = task.newWords;
    currentBook.review_count = task.reviewWords;
    if (pgModeSupported && pgModeCheckbox?.checked) {
      pgModeStored = true;
      persistPgMode();
      renderPgMode();
    }
    void 0;
  } catch (error) {
    void 0;
  } finally {
    saveBusy = false;
    finishTask.disabled = false;
  }
});
hydrateLive();

  return () => {
    environment.cleanup();
  };
}
