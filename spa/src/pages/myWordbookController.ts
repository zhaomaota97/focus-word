// Generated from the reverse-engineered my-wordbook.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface MyWordbookControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountMyWordbookController(root: HTMLElement, controllerOptions: MyWordbookControllerOptions): () => void {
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
let bookId = params.get('book_id') || '';
let created = null;
try { created = JSON.parse(sessionStorage.getItem('shanbay:my-wordbook-created') || 'null'); } catch { created = null; }
if (!bookId && created?.bookId) bookId = created.bookId;
const requestedBookId = bookId;
const toast = document.querySelector('#mybookToast');
const list = document.querySelector('#rv_my_wordbook');
const empty = document.querySelector('#empty_view');
const progress = document.querySelector('#word_book_progress');
const intelligent = document.querySelector('#switch_intelligent');
const intelligentTip = document.querySelector('#tv_tip');
const intelligentMode = document.querySelector('#ll_mode');
const speedButton = document.querySelector('#ll_speed');
const relearnBackdrop = document.querySelector('#relearnBackdrop');
const relearnDialog = document.querySelector('#relearnDialog');
const relearnStep1 = document.querySelector('#relearnStep1');
const relearnStep2 = document.querySelector('#relearnStep2');
const relearnOptions = [...document.querySelectorAll('[data-relearn-type]')];
const relearnContinue = document.querySelector('#relearnContinue');
const speedBackdrop = document.querySelector('#speedWordsBackdrop');
const speedDialog = document.querySelector('#speedWordsDialog');
const speedViews = {
  choose: document.querySelector('#speedWordsChoose'),
  confirm: document.querySelector('#speedWordsConfirm'),
  filtering: document.querySelector('#speedWordsFiltering'),
  success: document.querySelector('#speedWordsSuccess'),
  none: document.querySelector('#speedWordsNoWords'),
};
const speedOptions = [...document.querySelectorAll('[data-speed-type]')];
const speedCount = document.querySelector('#speedWordsCount');
const speedDays = document.querySelector('#speedWordsDays');
const speedSuccessContent = document.querySelector('#speedWordsSuccessContent');
let toastTimer = 0;
let currentBookData = null;
let currentNewCount = 0;
let intelligentSaving = false;
let relearnType = 0;
let relearnSubmitting = false;
let speedType = 1;
let speedData = null;
let speedOperation = 0;
let speedAnimation = null;

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function setProgress(finished, total) {
  const safeTotal = Number(total || 0);
  const safeFinished = Number(finished || 0);
  const percent = safeTotal > 0 ? Math.min(100, Math.max(0, Math.round((safeFinished * 100) / safeTotal))) : 0;
  document.querySelector('#tv_task_progress').textContent = `已学: ${safeFinished}/${safeTotal}`;
  progress.setAttribute('aria-valuenow', String(percent));
  progress.querySelector('i').style.width = `${percent}%`;
}

function applyIntelligent(value) {
  intelligent.classList.toggle('is-on', value);
  intelligent.setAttribute('aria-checked', String(value));
  intelligentTip.textContent = value ? '已开启，将根据学习情况智能调整顺序' : '将按单词书顺序出词';
}

async function loadIntelligentStatus() {
  if (!currentBookData?.allow_intelligent_output) {
    intelligentMode.hidden = true;
    return;
  }
  intelligentMode.hidden = false;
  try {
    const status = await ShanbayApi.get('/wordslearning/user_learning/intelligent_output/status');
    applyIntelligent(Number(status?.status) === 1);
  } catch (error) {
    console.warn('intelligent output status unavailable', error.status || error.message);
    applyIntelligent(false);
  }
}

async function saveIntelligent() {
  if (intelligentSaving || intelligentMode.hidden) return;
  const checked = intelligent.getAttribute('aria-checked') === 'true';
  const next = !checked;
  intelligentSaving = true;
  applyIntelligent(next);
  try {
    await ShanbayApi.put('/wordslearning/user_learning/intelligent_output/status', { status: next ? 1 : 0 });
  } catch (error) {
    applyIntelligent(checked);
    void 0;
  } finally {
    intelligentSaving = false;
  }
}

function renderRelearnSelection() {
  relearnOptions.forEach((option) => {
    const selected = Number(option.dataset.relearnType) === relearnType;
    option.classList.toggle('is-selected', selected);
    option.setAttribute('aria-pressed', String(selected));
  });
  relearnContinue.disabled = relearnType === 0 || relearnSubmitting;
}

function closeRelearnDialog() {
  relearnDialog.hidden = true;
  relearnBackdrop.hidden = true;
  relearnStep2.hidden = true;
  relearnStep1.hidden = false;
  relearnType = 0;
  renderRelearnSelection();
}

function openRelearnDialog() {
  if (!bookId) {
    void 0;
    return;
  }
  relearnStep1.hidden = false;
  relearnStep2.hidden = true;
  relearnType = 0;
  renderRelearnSelection();
  relearnBackdrop.hidden = false;
  relearnDialog.hidden = false;
}

function showSpeedView(name) {
  Object.entries(speedViews).forEach(([key, view]) => { view.hidden = key !== name; });
}

function renderSpeedSelection() {
  speedOptions.forEach((option) => {
    const selected = Number(option.dataset.speedType) === speedType;
    option.classList.toggle('is-selected', selected);
    option.setAttribute('aria-pressed', String(selected));
    const marker = option.querySelector('img');
    if (marker) marker.hidden = !selected;
  });
}

function closeSpeedDialog() {
  speedOperation += 1;
  speedDialog.hidden = true;
  speedBackdrop.hidden = true;
  speedData = null;
  if (speedAnimation) {
    speedAnimation.destroy();
    speedAnimation = null;
  }
}

function openSpeedDialog() {
  if (!bookId) {
    void 0;
    return;
  }
  speedType = 1;
  speedData = null;
  renderSpeedSelection();
  showSpeedView('choose');
  speedBackdrop.hidden = false;
  speedDialog.hidden = false;
}

async function readSpeedTask(path) {
  const response = await fetch(`/shanbay-api${path}`, { cache: 'no-store' });
  const text = await response.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); } catch {}
  }
  return { status: response.status, payload };
}

async function pollSpeedTask(path, operation) {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (operation !== speedOperation) throw new Error('操作已取消');
    const { status, payload } = await readSpeedTask(path);
    if (status === 200) return payload;
    if (status !== 201 && status !== 202) throw new Error(payload?.msg || payload?.message || `HTTP ${status}`);
  }
  throw new Error('同步超时');
}

async function previewSpeedWords() {
  const operation = ++speedOperation;
  showSpeedView('filtering');
  try {
    const task = await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/preview_filter_tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    });
    if (!task?.task_id) throw new Error('预览任务缺少 task_id');
    const result = await pollSpeedTask(
      `/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/preview_filter_tasks/${encodeURIComponent(task.task_id)}`,
      operation,
    );
    const count = Number(result?.items_count || 0);
    const days = Math.floor(count / currentNewCount);
    speedData = { count, days };
    if (!count) {
      showSpeedView('none');
      return;
    }
    speedCount.textContent = `这本书有 ${count} 个词你已经较熟悉（熟悉度 ≥ 3 星），同步后不用当新词重学，直接按现有熟悉度安排复习。`;
    speedDays.classList.add('speed-days-icon');
    speedDays.textContent = `预计提前 ${days} 天学完新词`;
    showSpeedView('confirm');
  } catch (error) {
    closeSpeedDialog();
    void 0;
  }
}

async function playSpeedSuccessAnimation() {
  const container = document.querySelector('#speedWordsSuccessAnimation');
  if (!container || !window.lottie) return;
  try {
    const response = await fetch('/apk-resources/assets/anim/speed_success.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const animationData = await response.json();
    if (speedAnimation) speedAnimation.destroy();
    speedAnimation = window.lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop: false,
      autoplay: true,
      animationData,
      rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
    });
  } catch (error) {
    container.dataset.animationError = error.message;
  }
}

async function executeSpeedFilter() {
  if (!speedData?.count) return;
  const operation = ++speedOperation;
  showSpeedView('filtering');
  try {
    const task = await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/filter_tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    });
    if (!task?.task_id) throw new Error('过滤任务缺少 task_id');
    await pollSpeedTask(
      `/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/filter_tasks/${encodeURIComponent(task.task_id)}`,
      operation,
    );
    const { count, days } = speedData;
    speedSuccessContent.textContent = days > 0
      ? `已为你同步 ${count} 个熟词，预计提前 ${days} 天学完新词`
      : `已为你同步 ${count} 个熟词`;
    showSpeedView('success');
    playSpeedSuccessAnimation();
    loadBook();
  } catch {
    closeSpeedDialog();
  }
}

function renderBook(book, detail = {}) {
  const material = book?.materialbook || book || {};
  const name = material.name || book?.name || params.get('book_name') || created?.name || '我的词书';
  const total = Number(material.total_count ?? book?.total_count ?? params.get('total_count') ?? created?.totalCount ?? 0);
  const finished = Number(book?.finished_count ?? material.finished_count ?? 0);
  currentBookData = material;
  bookId = String(material.id || book?.materialbook_id || bookId || '');
  currentNewCount = Number(book?.new_count ?? material.new_count ?? 0);
  document.querySelector('#tv_current_book_name').textContent = name;
  document.querySelector('#tv_task_progress').textContent = `已学: ${finished}/${total}`;
  const desc = material.description || '';
  const descNode = document.querySelector('#tv_current_book_desc');
  descNode.textContent = desc;
  descNode.hidden = !desc;
  const cover = material.icon_url || book?.icon_url || '';
  if (cover) document.querySelector('#iv_current_book').src = cover;
  setProgress(finished, total);
  document.querySelector('#tv_new_word').textContent = String(book?.new_count ?? '--');
  document.querySelector('#tv_review_word').textContent = String(book?.review_count ?? '--');
  document.querySelector('#tv_proportion').textContent = book?.new_count && book?.review_count ? `${book.new_count}:${book.review_count}` : '--';
  document.querySelector('#tv_new_word_unit').textContent = String(book?.new_count ?? '--');
  document.querySelector('#tv_review_word_unit').textContent = String(book?.review_count ?? '--');
  speedButton.hidden = Number(material.status) === 1;
  speedButton.style.visibility = Number(material.status) === 1 ? 'hidden' : 'visible';
  const speedLabel = document.querySelector('#tv_speed');
  if (speedLabel) speedLabel.textContent = '过滤熟词';
  intelligentMode.hidden = !material.allow_intelligent_output;
  const unitFilter = document.querySelector('#ll_filter_unit');
  if (unitFilter) unitFilter.hidden = !material.supports_unit_learning;
  const unitTask = document.querySelector('#ll_task_unit');
  if (unitTask) unitTask.hidden = !material.supports_unit_learning;
  list.replaceChildren();
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'mybook-list-card';
  const image = document.createElement('img');
  image.src = cover || '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_book_cover.webp';
  image.alt = '';
  const label = document.createElement('span');
  label.textContent = name;
  card.append(image, label);
  list.append(card);
  empty.hidden = true;
  document.documentElement.dataset.shanbayDataSource = 'api';
  if (detail?.total_count && !total) setProgress(finished, detail.total_count);
  loadIntelligentStatus();
}

async function loadBook() {
  if (created && String(created.bookId) === String(bookId)) {
    renderBook({ materialbook: { id: created.bookId, name: created.name, total_count: created.totalCount, allow_intelligent_output: true }, total_count: created.totalCount });
  }
  try {
    const payload = requestedBookId
      ? await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(requestedBookId)}`)
      : await ShanbayApi.get('/wordsapp/user_material_books/current');
    renderBook(payload);
    ShanbayApi.markSource('api');
  } catch (error) {
    if (!created) {
      document.querySelector('#tv_current_book_name').textContent = '词书读取失败';
      document.querySelector('#tv_task_progress').textContent = `错误：${error.message}`;
      empty.hidden = false;
      empty.textContent = '词书读取失败';
      ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    }
  }
}

relearnOptions.forEach((option) => option.addEventListener('click', () => {
  relearnType = Number(option.dataset.relearnType) || 0;
  renderRelearnSelection();
}));
relearnContinue.addEventListener('click', () => {
  if (!relearnType) return;
  relearnStep1.hidden = true;
  relearnStep2.hidden = false;
});
document.querySelector('#relearnCancel').addEventListener('click', closeRelearnDialog);
document.querySelector('#relearnResetCancel').addEventListener('click', closeRelearnDialog);
document.querySelector('#relearnConfirm').addEventListener('click', async () => {
  if (!bookId || !relearnType || relearnSubmitting) return;
  const simple = relearnType === 2;
  relearnSubmitting = true;
  renderRelearnSelection();
  closeRelearnDialog();
  try {
    await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/${simple ? 'simple/reinit' : 'reinit'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    });
    showToast('重置成功');
    await loadBook();
  } catch (error) {
    void 0;
  } finally {
    relearnSubmitting = false;
    renderRelearnSelection();
  }
});

speedOptions.forEach((option) => option.addEventListener('click', () => {
  speedType = Number(option.dataset.speedType) || 1;
  renderSpeedSelection();
}));
speedBackdrop.addEventListener('click', closeSpeedDialog);
document.querySelector('#speedWordsChooseCancel').addEventListener('click', closeSpeedDialog);
document.querySelector('#speedWordsConfirmCancel').addEventListener('click', closeSpeedDialog);
document.querySelector('#speedWordsNoWordsOk').addEventListener('click', closeSpeedDialog);
document.querySelector('#speedWordsSuccessOk').addEventListener('click', closeSpeedDialog);
document.querySelector('#speedWordsStart').addEventListener('click', () => {
  if (speedType === 2) {
    closeSpeedDialog();
    window.location.href = '/shanbay-web/words/app/vocab-quiz?from=desk';
    return;
  }
  if (!currentNewCount) {
    closeSpeedDialog();
    void 0;
    return;
  }
  previewSpeedWords();
});
document.querySelector('#speedWordsConfirmGo').addEventListener('click', executeSpeedFilter);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !speedDialog.hidden) closeSpeedDialog();
});

document.querySelector('#book_store').addEventListener('click', () => { location.href = './book-store.html'; });
document.querySelector('#bl_lexicon').addEventListener('click', () => { location.href = './book.html'; });
document.querySelector('#tv_adjust_task').addEventListener('click', () => { location.href = `./book-task.html?book=${encodeURIComponent(bookId)}`; });
document.querySelector('#fl_quick_learn').addEventListener('click', () => { location.href = './quick-review.html'; });
document.querySelector('#ll_word_progress').addEventListener('click', () => { location.href = '/shanbay-web/words/app/learning-dashboard?tabIndex=2'; });
document.querySelector('#ll_relearn').addEventListener('click', openRelearnDialog);
speedButton.addEventListener('click', openSpeedDialog);
intelligent.addEventListener('click', saveIntelligent);
const categoryButtons = [...document.querySelectorAll('#tab_category button')];
const categoryBookNodes = [document.querySelector('#container_header'), document.querySelector('#container_desktop')].filter(Boolean);
const categoryPhraseNode = document.querySelector('#container_phrase');
function selectCategory(index) {
  categoryButtons.forEach((button, buttonIndex) => {
    button.classList.toggle('is-active', buttonIndex === index);
    button.setAttribute('aria-selected', String(buttonIndex === index));
  });
  categoryBookNodes.forEach((node) => { node.hidden = index !== 0; });
  if (categoryPhraseNode) categoryPhraseNode.hidden = index !== 1;
}
categoryButtons.forEach((button, index) => {
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-selected', String(index === 0));
  button.addEventListener('click', () => selectCategory(index));
});
selectCategory(0);
renderRelearnSelection();
renderSpeedSelection();
loadBook();
  return () => {
    environment.cleanup();
  };
}
