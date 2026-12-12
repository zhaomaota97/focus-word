// Generated from the reverse-engineered book-plan.js controller. Do not edit by hand.

// @ts-nocheck

import type { QueryClient } from '@tanstack/react-query';

import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';



export interface BookPlanControllerOptions extends LegacyNavigationOptions {

  queryClient: QueryClient;

  pokedexMode?: boolean;

}



export function mountBookPlanController(root: HTMLElement, controllerOptions: BookPlanControllerOptions): () => void {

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



const toast = document.querySelector('#deskToast');

const intelligent = document.querySelector('#intelligentSwitch');

const intelligentTip = document.querySelector('[data-android-id$="tv_tip"]');

const storageKey = 'shanbay.bookPlan.intelligent';

const relearnButton = document.querySelector('#relearnButton');

const relearnBackdrop = document.querySelector('#relearnBackdrop');

const relearnDialog = document.querySelector('#relearnDialog');

const relearnStep1 = document.querySelector('#relearnStep1');

const relearnStep2 = document.querySelector('#relearnStep2');

const relearnOptions = [...document.querySelectorAll('[data-relearn-type]')];

const relearnContinue = document.querySelector('#relearnContinue');

const relearnConfirm = document.querySelector('#relearnConfirm');

let requestedBookId = new URLSearchParams(location.search).get('book') || '';

let currentBookId = '';

let currentBookData = null;

let currentBookType = 0;

let currentNewCount = 0;

let relearnType = 0;

let relearnSubmitting = false;

let timer = 0;



function show(message) {

  clearTimeout(timer);

  toast.textContent = message;

  toast.classList.add('is-visible');

  timer = setTimeout(() => toast.classList.remove('is-visible'), 1800);

}



function setText(selector, value) {

  const node = document.querySelector(selector);

  if (node && value !== undefined && value !== null && value !== '') node.textContent = String(value);

}



function setPhraseText(id, value) {

  const node = document.querySelector(`#phraseDesk [data-android-id$="${id}"]`);

  if (node && value !== undefined && value !== null && value !== '') node.textContent = String(value);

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

  if (!currentBookId) {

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

relearnBackdrop.addEventListener('click', closeRelearnDialog);

relearnButton.addEventListener('click', openRelearnDialog);

document.addEventListener('keydown', (event) => {

  if (event.key === 'Escape' && !relearnDialog.hidden) closeRelearnDialog();

});



const speedWordsButton = document.querySelector('#speedWordsButton');

const speedWordsBackdrop = document.querySelector('#speedWordsBackdrop');

const speedWordsDialog = document.querySelector('#speedWordsDialog');

const speedWordsViews = {

  choose: document.querySelector('#speedWordsChoose'),

  confirm: document.querySelector('#speedWordsConfirm'),

  filtering: document.querySelector('#speedWordsFiltering'),

  success: document.querySelector('#speedWordsSuccess'),

  none: document.querySelector('#speedWordsNoWords'),

};

const speedWordsOptions = [...document.querySelectorAll('[data-speed-type]')];

const speedWordsCount = document.querySelector('#speedWordsCount');

const speedWordsDays = document.querySelector('#speedWordsDays');

const speedWordsSuccessContent = document.querySelector('#speedWordsSuccessContent');

let speedWordsType = 1;

let speedWordsData = null;

let speedWordsOperation = 0;

let speedWordsSuccessAnimation = null;



function showSpeedWordsView(name) {

  Object.entries(speedWordsViews).forEach(([key, view]) => { view.hidden = key !== name; });

}



function renderSpeedWordsSelection() {

  speedWordsOptions.forEach((option) => {

    const selected = Number(option.dataset.speedType) === speedWordsType;

    option.classList.toggle('is-selected', selected);

    option.setAttribute('aria-pressed', String(selected));

    const check = option.querySelector('img');

    if (check) check.hidden = !selected;

  });

}



function closeSpeedWords() {

  speedWordsOperation += 1;

  speedWordsDialog.hidden = true;

  speedWordsBackdrop.hidden = true;

  speedWordsData = null;

  if (speedWordsSuccessAnimation) {

    speedWordsSuccessAnimation.destroy();

    speedWordsSuccessAnimation = null;

  }

}



function openSpeedWords() {

  if (!currentBookId) {

    void 0;

    return;

  }

  speedWordsType = 1;

  speedWordsData = null;

  renderSpeedWordsSelection();

  showSpeedWordsView('choose');

  speedWordsBackdrop.hidden = false;

  speedWordsDialog.hidden = false;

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

    if (operation !== speedWordsOperation) throw new Error('\u64cd\u4f5c\u5df2\u53d6\u6d88');

    const { status, payload } = await readSpeedTask(path);

    if (status === 200) return payload;

    if (status !== 201 && status !== 202) throw new Error(payload?.msg || payload?.message || `HTTP ${status}`);

  }

  throw new Error('\u540c\u6b65\u8d85\u65f6');

}



async function previewSpeedWords() {

  const operation = ++speedWordsOperation;

  showSpeedWordsView('filtering');

  try {

    const task = await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/items/preview_filter_tasks`, {

      method: 'POST',

      headers: { 'Content-Type': 'application/json; charset=UTF-8' },

    });

    if (!task?.task_id) throw new Error('\u9884\u89c8\u4efb\u52a1\u7f3a\u5c11 task_id');

    const result = await pollSpeedTask(

      `/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/items/preview_filter_tasks/${encodeURIComponent(task.task_id)}`,

      operation,

    );

    const count = Number(result?.items_count || 0);

    const days = Math.floor(count / currentNewCount);

    speedWordsData = { count, days };

    if (!count) {

      showSpeedWordsView('none');

      return;

    }

    speedWordsCount.textContent = `\u8fd9\u672c\u4e66\u6709 ${count} \u4e2a\u8bcd\u4f60\u5df2\u7ecf\u8f83\u719f\u6089\uff08\u719f\u6089\u5ea6 \u2265 3 \u661f\uff09\uff0c\u540c\u6b65\u540e\u4e0d\u7528\u5f53\u65b0\u8bcd\u91cd\u5b66\uff0c\u76f4\u63a5\u6309\u73b0\u6709\u719f\u6089\u5ea6\u5b89\u6392\u590d\u4e60\u3002`;

    speedWordsDays.classList.add('speed-days-icon');
    speedWordsDays.textContent = `\u9884\u8ba1\u63d0\u524d ${days} \u5929\u5b66\u5b8c\u65b0\u8bcd`;

    showSpeedWordsView('confirm');

  } catch (error) {

    closeSpeedWords();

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

    if (speedWordsSuccessAnimation) speedWordsSuccessAnimation.destroy();

    speedWordsSuccessAnimation = window.lottie.loadAnimation({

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



async function executeSpeedWordsFilter() {

  if (!speedWordsData?.count) return;

  const operation = ++speedWordsOperation;

  showSpeedWordsView('filtering');

  try {

    const task = await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/items/filter_tasks`, {

      method: 'POST',

      headers: { 'Content-Type': 'application/json; charset=UTF-8' },

    });

    if (!task?.task_id) throw new Error('\u8fc7\u6ee4\u4efb\u52a1\u7f3a\u5c11 task_id');

    await pollSpeedTask(

      `/wordsapp/user_material_books/${encodeURIComponent(currentBookId)}/learning/items/filter_tasks/${encodeURIComponent(task.task_id)}`,

      operation,

    );

    const { count, days } = speedWordsData;

    speedWordsSuccessContent.textContent = days > 0

      ? `\u5df2\u4e3a\u4f60\u540c\u6b65 ${count} \u4e2a\u719f\u8bcd\uff0c\u9884\u8ba1\u63d0\u524d ${days} \u5929\u5b66\u5b8c\u65b0\u8bcd`

      : `\u5df2\u4e3a\u4f60\u540c\u6b65 ${count} \u4e2a\u719f\u8bcd`;

    showSpeedWordsView('success');

    playSpeedSuccessAnimation();

    hydrateLive();

  } catch {

    closeSpeedWords();

  }

}



speedWordsOptions.forEach((option) => option.addEventListener('click', () => {

  speedWordsType = Number(option.dataset.speedType) || 1;

  renderSpeedWordsSelection();

}));

speedWordsButton.addEventListener('click', openSpeedWords);

speedWordsBackdrop.addEventListener('click', closeSpeedWords);

document.querySelector('#speedWordsChooseCancel').addEventListener('click', closeSpeedWords);

document.querySelector('#speedWordsConfirmCancel').addEventListener('click', closeSpeedWords);

document.querySelector('#speedWordsNoWordsOk').addEventListener('click', closeSpeedWords);

document.querySelector('#speedWordsSuccessOk').addEventListener('click', closeSpeedWords);

document.querySelector('#speedWordsStart').addEventListener('click', () => {

  if (speedWordsType === 2) {

    closeSpeedWords();

    window.location.href = '/shanbay-web/words/app/vocab-quiz?from=desk';

    return;

  }

  if (!currentNewCount) {

    closeSpeedWords();

    void 0;

    return;

  }

  previewSpeedWords();

});

document.querySelector('#speedWordsConfirmGo').addEventListener('click', executeSpeedWordsFilter);

document.addEventListener('keydown', (event) => {

  if (event.key === 'Escape' && !speedWordsDialog.hidden) closeSpeedWords();

});

relearnConfirm.addEventListener('click', async () => {

  if (!currentBookId || !relearnType || relearnSubmitting) return;

  const bookId = currentBookId;

  const simple = relearnType === 2;

  relearnSubmitting = true;

  renderRelearnSelection();

  closeRelearnDialog();

  try {

    await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/${simple ? 'simple/reinit' : 'reinit'}`, {

      method: 'POST',

      headers: { 'Content-Type': 'application/json; charset=UTF-8' },

    });

    show('重置成功');

    await hydrateLive();

  } catch (error) {

    void 0;

  } finally {

    relearnSubmitting = false;

    renderRelearnSelection();

  }

});



function applyIntelligent(value) {

  intelligent.classList.toggle('is-on', value);

  intelligent.setAttribute('aria-checked', String(value));

  intelligentTip.textContent = value

    ? '已开启，将根据学习情况智能调整顺序'

    : '将按单词书顺序出词';

}



let intelligentOn = false;

let intelligentPending = false;



const bookStore = document.querySelector('#bookStore');

const tabOfficial = document.querySelector('#tabOfficial');

const tabCustom = document.querySelector('#tabCustom');
const bookActionBackdrop = document.querySelector('#bookActionBackdrop');
const bookActionSheet = document.querySelector('#bookActionSheet');
const bookActionTitle = document.querySelector('#bookActionTitle');
const bookActionDelete = document.querySelector('#bookActionDelete');
const bookActionEdit = document.querySelector('#bookActionEdit');
const bookActionRename = document.querySelector('#bookActionRename');
const bookActionShare = document.querySelector('#bookActionShare');
const bookActionStudy = document.querySelector('#bookActionStudy');
const bookActionCancel = document.querySelector('#bookActionCancel');
let pokedexActionCategory = null;

const myWordbookGrid = document.querySelector('#myWordbookGrid');

const myWordbookEmpty = document.querySelector('#myWordbookEmpty');

const myWordbookLoading = document.querySelector('#myWordbookLoading');

const myWordbookScroll = document.querySelector('#myWordbookScroll');

const toBookLearnt = document.querySelector('#toBookLearnt');

const deleteBackdrop = document.querySelector('#deleteBackdrop');

const deleteDialog = document.querySelector('#deleteDialog');

const deleteDescription = document.querySelector('#deleteDescription');

const deleteConfirm = document.querySelector('#deleteConfirm');

const deleteConfirmCheck = document.querySelector('#deleteConfirmCheck');



let libraryCategory = controllerOptions.pokedexMode ? 'CUSTOM' : 'OFFICIAL';

let pokedexBookId = '';

let libraryPage = 1;

let libraryTotal = 0;

let libraryLoading = false;

let libraryRequest = 0;

let hydrateRequest = 0;

let deleteTarget = null;



const DEFAULT_COVER = '/apk-resources/res/drawable-xxhdpi/biz_words_lexicon_book_cover_default.webp';

const POKEDEX_GROUP_ICONS = {

  form: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_word_test_new.webp',

  grammar: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_learning_profile_bar.webp',

  morph: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_notes_my_favorite_book_cover.webp',

  frequency: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_data.webp',

  domain: '/apk-resources/res/drawable-xxhdpi/biz_words_book_icon_plan_title_circle.webp',

  scene: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_favorites_new.webp',

  emotion: '/apk-resources/res/drawable-xxhdpi/biz_words_checkin_goto.webp',

  register: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_learn_setting.png',

  logic: '/apk-resources/res/drawable-xxhdpi/biz_words_book_setting_seed.webp',

  application: '/apk-resources/res/drawable-xxhdpi/biz_words_icon_home_more.png',

};



function materialOf(payload) {

  return payload?.materialbook || {};

}



function materialIdOf(payload) {

  return String(payload?.materialbook_id || payload?.materialbook?.id || payload?.id || '');

}



function closeCardOverlays() {

  document.querySelectorAll('.book-more-overlay').forEach((node) => { node.hidden = true; });

}



function closeDelete() {

  deleteTarget = null;

  deleteDialog.hidden = true;

  deleteBackdrop.hidden = true;

  deleteConfirmCheck.checked = false;

  deleteConfirm.disabled = true;

}



function makeElement(tag, className, text) {

  const node = document.createElement(tag);

  if (className) node.className = className;

  if (text !== undefined) node.textContent = text;

  return node;

}



function renderLibraryCard(payload) {

  const book = materialOf(payload);

  const bookId = materialIdOf(payload);

  const card = makeElement('div', 'store-book');

  card.tabIndex = 0;

  card.setAttribute('role', 'button');

  card.dataset.bookId = bookId;

  card.dataset.bookType = 'OFFICIAL';

  card.setAttribute('aria-label', book.name || '单词书');



  const cover = makeElement('div', 'store-cover');

  const image = makeElement('img');

  image.dataset.androidId = 'com.shanbay.sentence:id/iv_book';

  image.src = book.icon_url || DEFAULT_COVER;

  image.alt = '';

  image.addEventListener('error', () => { image.src = DEFAULT_COVER; }, { once: true });

  cover.appendChild(image);



  const info = makeElement('span', 'book-cover-info');

  info.dataset.androidId = 'com.shanbay.sentence:id/ll_book_info';

  const finished = Number(payload.finished_count ?? payload.finish_count ?? 0);

  const total = Number(payload.total_count ?? book.total_count ?? 0);

  const progress = makeElement('b', '', `${finished}/${total}`);

  progress.dataset.androidId = 'com.shanbay.sentence:id/tv_book_progress';

  info.appendChild(progress);

  cover.appendChild(info);



  const overlay = makeElement('div', 'book-more-overlay');

  overlay.dataset.androidId = 'com.shanbay.sentence:id/container_more';

  overlay.hidden = true;

  const remove = makeElement('button', 'book-remove', '');

  remove.type = 'button';

  remove.dataset.androidId = 'com.shanbay.sentence:id/delete';

  remove.setAttribute('aria-label', '删除');

  remove.innerHTML = '<svg viewBox="0 0 14 15" aria-hidden="true"><path fill="#fff" fill-opacity=".8" d="M8.224 0c1.014 0 1.909.668 2.197 1.641L10.675 2.5h2.45c.345 0 .625.28.625.625s-.28.625-.625.625h-.625v8.542a2.292 2.292 0 0 1-2.292 2.291H3.542a2.292 2.292 0 0 1-2.292-2.291V3.75H.625A.625.625 0 0 1 .625 2.5h2.45l.254-.859A2.292 2.292 0 0 1 5.526 0h2.698ZM2.5 12.292c0 .575.467 1.041 1.042 1.041h6.666c.575 0 1.042-.466 1.042-1.041V3.75H2.5v8.542Zm2.292-6.042c.345 0 .625.28.625.625v3.333a.625.625 0 0 1-1.25 0V6.875c0-.345.28-.625.625-.625Zm2.083 0c.345 0 .625.28.625.625v3.333a.625.625 0 0 1-1.25 0V6.875c0-.345.28-.625.625-.625Zm2.083 0c.345 0 .625.28.625.625v3.333a.625.625 0 0 1-1.25 0V6.875c0-.345.28-.625.625-.625ZM5.526 1.25c-.461 0-.866.303-.998.745l-.15.505h4.994l-.15-.505a1.042 1.042 0 0 0-.998-.745H5.526Z"/></svg>';

  remove.addEventListener('click', (event) => {

    event.stopPropagation();

    openDelete(payload);

  });

  const learnWrap = makeElement('div', 'book-learn-wrap');

  const learn = makeElement('button', 'book-learn', '学习');

  learn.type = 'button';

  learn.dataset.androidId = 'com.shanbay.sentence:id/learn';

  learn.addEventListener('click', async (event) => {

    event.stopPropagation();

    await selectCurrentBook(bookId);

  });

  learnWrap.append(learn);

  overlay.append(remove, learnWrap);

  cover.appendChild(overlay);



  const title = makeElement('strong', '', book.name || '');

  title.dataset.androidId = 'com.shanbay.sentence:id/tv_book_name';

  card.append(cover, title);



  const activate = () => {

    const overlay = cover.querySelector('.book-more-overlay');

    const wasOpen = overlay && !overlay.hidden;

    closeCardOverlays();

    if (overlay) overlay.hidden = wasOpen;

  };

  card.addEventListener('click', activate);

  card.addEventListener('keydown', (event) => {

    if (event.key === 'Enter' || event.key === ' ') {

      event.preventDefault();

      activate();

    }

  });

  return card;

}



function closePokedexActions() {
  pokedexActionCategory = null;
  bookActionSheet.hidden = true;
  bookActionBackdrop.hidden = true;
}

function openPokedexActions(category) {
  pokedexActionCategory = category;
  bookActionTitle.textContent = category.name || '';
  bookActionDelete.hidden = true;
  bookActionEdit.hidden = true;
  bookActionRename.hidden = true;
  bookActionShare.hidden = true;
  bookActionStudy.hidden = false;
  bookActionStudy.textContent = '查看词表';
  bookActionBackdrop.hidden = false;
  bookActionSheet.hidden = false;
}

function renderPokedexCard(category, onOpen) {

  const card = makeElement('div', 'store-book');

  card.tabIndex = 0;

  card.setAttribute('role', 'button');

  card.dataset.categoryId = String(category.id);

  card.dataset.bookType = 'POKEDEX';

  const cover = makeElement('div', 'store-cover');

  const image = makeElement('img');

  image.src = POKEDEX_GROUP_ICONS[category.group_key] || DEFAULT_COVER;

  image.alt = '';

  cover.appendChild(image);

  const info = makeElement('span', 'book-cover-info');

  info.appendChild(makeElement('b', '', `${Number(category.word_count || 0).toLocaleString('zh-CN')} \u4e2a\u5355\u8bcd`));

  cover.appendChild(info);

  card.append(cover, makeElement('strong', '', category.name || ''));

  const activate = () => onOpen(category);

  card.addEventListener('click', activate);

  card.addEventListener('keydown', (event) => {

    if (event.key === 'Enter' || event.key === ' ') {

      event.preventDefault();

      activate();

    }

  });

  return card;

}



async function openPokedexCategory(category) {

  myWordbookLoading.hidden = false;

  myWordbookEmpty.hidden = true;

  try {

    const payload = await ShanbayApi.get(`/pokedex/categories/${category.id}/words`, {

      page: 1,

      ipp: 60,

      book_id: pokedexBookId,

    });

    const cards = [];

    const back = renderPokedexCard({

      id: `back-${category.id}`,

      group_key: category.group_key,

      name: '\u8fd4\u56de\u56fe\u9274',

      word_count: category.word_count,

    }, () => { void loadPokedexLibrary(true); });

    cards.push(back);

    (payload.words || []).forEach((word) => {

      const definition = word.definition_cn || (word.pos || []).join(' ');

      cards.push(renderPokedexCard({

        id: word.vocabulary_id,

        group_key: category.group_key,

        name: word.word,

        word_count: 0,

        definition,

      }, () => {}));

      const info = cards[cards.length - 1].querySelector('.book-cover-info b');

      if (info) info.textContent = definition || word.ipa_uk || word.ipa_us || '';

    });

    myWordbookGrid.replaceChildren(...cards);

    libraryTotal = cards.length;

    libraryPage = 2;

  } catch (error) {

      void 0;

  } finally {

    myWordbookLoading.hidden = true;

  }

}



async function loadPokedexLibrary(reset = false) {

  if (libraryLoading) return;

  if (reset) {

    libraryRequest += 1;

    libraryPage = 1;

    libraryTotal = 0;

    myWordbookGrid.replaceChildren();

    myWordbookEmpty.hidden = true;

    closeCardOverlays();

  }

  const requestId = libraryRequest;

  libraryLoading = true;

  myWordbookLoading.hidden = false;

  try {

    const payload = await ShanbayApi.get('/pokedex/catalog', { book_id: currentBookId });

    if (requestId !== libraryRequest) return;

    pokedexBookId = String(payload?.book?.id || currentBookId || '');

    const categories = payload?.categories || [];

    myWordbookGrid.replaceChildren(...categories.map((category) => renderPokedexCard(category, (value) => {

      openPokedexActions(value);

    })));

    libraryTotal = categories.length;

    libraryPage = 2;

    myWordbookEmpty.hidden = categories.length > 0;

    myWordbookGrid.dataset.pokedexBookId = pokedexBookId;

    myWordbookGrid.dataset.pokedexBookName = payload?.book?.name || '';

    myWordbookGrid.dataset.pokedexCategories = String(categories.length);

    myWordbookGrid.dataset.pokedexWords = String(payload?.stats?.words || 0);

  } catch (error) {

    if (requestId === libraryRequest) {

      myWordbookEmpty.hidden = false;

      void 0;

    }

  } finally {

    if (requestId === libraryRequest) {

      libraryLoading = false;

      myWordbookLoading.hidden = true;

    }

  }

}



function openDelete(payload) {

  deleteTarget = payload;

  const book = materialOf(payload);

  const learned = Number(payload.finished_count ?? payload.finish_count ?? 0);

  deleteDescription.textContent = `你已学习了《${book.name || ''}》的 ${learned} 个单词，确认要删除吗？`;

  deleteConfirmCheck.checked = false;

  deleteConfirm.disabled = true;

  deleteBackdrop.hidden = false;

  deleteDialog.hidden = false;

}



async function selectCurrentBook(bookId) {

  if (!bookId) return;

  closeCardOverlays();

  try {

    await ShanbayApi.put('/wordsapp/user_material_books/current', { materialbook_id: bookId });

    requestedBookId = '';

    void 0;

    await hydrateLive();

  } catch (error) {

    void 0;

  }

}



async function loadLibrary(reset = false) {

  if (controllerOptions.pokedexMode && libraryCategory === 'CUSTOM') {

    await loadPokedexLibrary(reset);

    return;

  }

  if (libraryLoading) return;

  if (reset) {

    libraryRequest += 1;

    libraryPage = 1;

    libraryTotal = 0;

    myWordbookGrid.replaceChildren();

    myWordbookEmpty.hidden = true;

    closeCardOverlays();

  }

  const requestId = libraryRequest;

  libraryLoading = true;

  myWordbookLoading.hidden = false;

  try {

    const page = libraryPage;

    const payload = await ShanbayApi.get('/wordsapp/user_material_books', {

      ipp: 10,

      page,

      book_category: libraryCategory,

    });

    if (requestId !== libraryRequest) return;

    const rows = (payload?.objects || []).filter((item) => {

      if (libraryCategory === 'CUSTOM') return true;

      return materialIdOf(item) !== currentBookId;

    });

    rows.forEach((payloadItem) => myWordbookGrid.appendChild(renderLibraryCard(payloadItem)));

    libraryTotal = Number(payload?.total || rows.length);

    libraryPage = page + 1;

    myWordbookEmpty.hidden = myWordbookGrid.children.length > 0;

  } catch (error) {

    if (requestId === libraryRequest) {

      myWordbookEmpty.hidden = false;

      void 0;

    }

  } finally {

    if (requestId === libraryRequest) {

      libraryLoading = false;

      myWordbookLoading.hidden = true;

    }

  }

}



bookActionBackdrop?.addEventListener('click', closePokedexActions);
bookActionCancel?.addEventListener('click', closePokedexActions);
bookActionStudy?.addEventListener('click', () => {
  const category = pokedexActionCategory;
  closePokedexActions();
  if (category) void openPokedexCategory(category);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && bookActionSheet && !bookActionSheet.hidden) closePokedexActions();
});

function setLibraryCategory(category) {

  if (libraryCategory === category) return;

  libraryCategory = category;

  const official = category === 'OFFICIAL';

  tabOfficial?.classList.toggle('is-active', official);

  tabCustom?.classList.toggle('is-active', !official);

  toBookLearnt.hidden = !official;

  void loadLibrary(true);

}



tabOfficial?.addEventListener('click', () => setLibraryCategory('OFFICIAL'));

tabCustom?.addEventListener('click', () => setLibraryCategory('CUSTOM'));

if (controllerOptions.pokedexMode) {

  tabOfficial?.classList.remove('is-active');

  tabCustom?.classList.add('is-active');

  toBookLearnt.hidden = true;

}



bookStore.addEventListener('click', () => { location.href = './book-store.html'; });

toBookLearnt.addEventListener('click', () => { location.href = './book-store.html'; });

myWordbookScroll.addEventListener('scroll', () => {

  if (libraryLoading || myWordbookGrid.children.length >= libraryTotal) return;

  if (myWordbookScroll.scrollTop + myWordbookScroll.clientHeight >= myWordbookScroll.scrollHeight - 80) {

    loadLibrary(false);

  }

});



deleteBackdrop.addEventListener('click', closeDelete);

document.querySelector('#deleteCancel').addEventListener('click', closeDelete);

deleteConfirmCheck.addEventListener('change', () => { deleteConfirm.disabled = !deleteConfirmCheck.checked; });

deleteConfirm.addEventListener('click', async () => {

  if (!deleteTarget) return;

  const bookId = materialIdOf(deleteTarget);

  try {

    await ShanbayApi.request(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}`, { method: 'DELETE' });

    closeDelete();

    show('删除成功');

    await hydrateLive();

  } catch (error) {

    void 0;

  }

});



document.addEventListener('keydown', (event) => {

  if (event.key !== 'Escape') return;

  closeCardOverlays();

  closeRename();

  closeDelete();

  closeShare();

});



intelligent.addEventListener('click', async () => {

  if (intelligentPending) return;

  const previous = intelligentOn;

  intelligentOn = !intelligentOn;

  intelligentPending = true;

  applyIntelligent(intelligentOn);

  try {

    await ShanbayApi.put('/wordslearning/user_learning/intelligent_output/status', {

      status: intelligentOn ? 1 : 0,

    });

  } catch (error) {

    intelligentOn = previous;

    applyIntelligent(intelligentOn);

    void 0;

  } finally {

    intelligentPending = false;

  }

});



const deskTabs = [...document.querySelectorAll('[data-desk-tab]')];

const wordSections = [...document.querySelectorAll('.word-only')];

const phraseDesk = document.querySelector('#phraseDesk');

function setDeskTab(name) {

  deskTabs.forEach((button) => button.classList.toggle('is-active', button.dataset.deskTab === name));

  wordSections.forEach((section) => { section.hidden = name !== 'words'; });

  phraseDesk.hidden = name !== 'phrases';

  document.querySelector('#nestedScroll').scrollTop = 0;

}

deskTabs.forEach((button) => button.addEventListener('click', () => setDeskTab(button.dataset.deskTab)));

document.querySelectorAll('[data-href]').forEach((button) => button.addEventListener('click', () => {

  button.classList.remove('has-new-quick-learn');

  location.href = button.dataset.href;

}));



function renderCurrentBook(current, statuses, ratios) {

  const book = materialOf(current);

  currentBookId = materialIdOf(current);

  currentBookData = { ...book, id: currentBookId };

  const learned = Number(current.finished_count ?? current.finish_count ?? 0);

  const total = Number(book.total_count ?? current.total_count ?? 0);

  setText('[data-android-id$="tv_current_book_name"]', book.name || '');

  const desc = document.querySelector('[data-android-id$="tv_current_book_desc"]');

  if (desc) {

    desc.textContent = book.description || '';

    desc.hidden = !book.description;

  }

  document.querySelector('.current-cover')?.setAttribute('src', book.icon_url || DEFAULT_COVER);

  document.querySelector('[data-android-id$="bl_lexicon"]')?.setAttribute(

    'href', `./book.html?book=${encodeURIComponent(currentBookId)}`,

  );

  setText('[data-android-id$="tv_task_progress"]', `已学: ${learned}/${total}`);

  const progress = total ? Math.max(0, Math.min(100, learned / total * 100)) : 0;

  const bar = document.querySelector('[data-android-id$="word_book_progress"] i');

  if (bar) bar.style.width = `${progress}%`;

  const finishedStatus = Number(current.status || 0) === 1;

  const newCount = finishedStatus

    ? 0

    : Number(statuses?.a_count ?? current.new_count ?? 0);

  const reviewCount = finishedStatus

    ? Number(statuses?.a_count || 0) + Number(statuses?.c_count || 0)

    : Number(statuses?.c_count ?? current.review_count ?? 0);

  currentBookType = Number(book.book_type ?? 0);

  currentNewCount = newCount;

  setText('[data-android-id$="tv_new_word"]', newCount);

  setText('[data-android-id$="tv_review_word"]', reviewCount);

  const ratioGroup = (ratios?.ratios || []).find((group) =>

    (group.learning_tasks || []).some((task) => task.id === current.learning_task_id));

  setText('[data-android-id$="tv_proportion"]', ratioGroup?.ratio || '--');

  const smartLine = document.querySelector('[data-android-id$="ll_mode"]');

  if (smartLine) smartLine.hidden = book.allow_intelligent_output === false;

  const speedButton = document.querySelector('#speedWordsButton');

  if (speedButton) speedButton.classList.toggle('is-native-invisible', finishedStatus);

}



function renderPhrase(book, record, current) {

  const phraseBook = book?.phrase_book || {};

  const bookId = phraseBook.id || book?.phrase_book_id;

  const unitCount = phraseBook.unit_ids?.length || 0;

  const learnedUnits = record?.unit_ids?.length || 0;

  const total = phraseBook.total_count || 0;

  if (phraseBook.name) setText('.phrase-book-card h2', phraseBook.name);

  if (phraseBook.icon_url) document.querySelector('.phrase-book-card img')?.setAttribute('src', phraseBook.icon_url);

  if (unitCount) setPhraseText('progress', `进度 ${learnedUnits}/${unitCount}单元`);

  if (current?.finished_count !== undefined) setPhraseText('count', `已学${current.finished_count}个短语`);

  const learn = document.querySelector('#phraseDesk [data-android-id$="learn"]');

  if (learn && bookId) learn.href = `./phrase-learning.html?book=${encodeURIComponent(bookId)}`;

  if (total && !unitCount) setPhraseText('progress', `共${total}个短语`);

}



function resetBookPlanData() {

  currentBookId = '';

  currentBookData = null;

  currentBookType = 0;

  currentNewCount = 0;

  setText('[data-android-id$="tv_current_book_name"]', '正在读取词书');

  setText('[data-android-id$="tv_task_progress"]', '已学: --/--');

  setText('[data-android-id$="tv_new_word"]', '--');

  setText('[data-android-id$="tv_review_word"]', '--');

  setText('[data-android-id$="tv_proportion"]', '--');

  setText('.phrase-book-card h2', '正在读取短语书');

  setPhraseText('progress', '--');

  setPhraseText('count', '--');

  myWordbookGrid.replaceChildren();

  myWordbookEmpty.hidden = true;

}



async function hydrateLive() {

  ShanbayApi.markSource('loading');

  resetBookPlanData();

  const requestId = ++hydrateRequest;

  try {

    let current;

    if (requestedBookId) {

      try {

        current = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(requestedBookId)}`);

      } catch (error) {

        if (error.status !== 404) throw error;

        const materialBook = await ShanbayApi.get(`/wordsapp/material_books/${encodeURIComponent(requestedBookId)}`);

        current = { materialbook: materialBook, materialbook_id: requestedBookId, finished_count: 0 };

      }

    } else {

      current = await ShanbayApi.get('/wordsapp/user_material_books/current');

    }

    const bookId = materialIdOf(current);

    const [statuses, ratios, phraseCurrent, intelligentStatus] = await Promise.all([

      bookId

        ? ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/statuses`).catch(() => null)

        : Promise.resolve(null),

      ShanbayApi.get('/wordsapp/material_book_learning_tasks/ratios', {

        umbook_status: Number(current.status || 0),

      }).catch(() => null),

      ShanbayApi.get('/wordslearning/phrase/user_books/current').catch(() => null),

      ShanbayApi.get('/wordslearning/user_learning/intelligent_output/status').catch(() => null),

    ]);

    let phraseRecord = null;

    const phraseBook = phraseCurrent?.phrase_book || {};

    const phraseBookId = phraseBook.id || phraseCurrent?.phrase_book_id;

    if (phraseBookId) {

      phraseRecord = await ShanbayApi.get(

        `/wordslearning/phrase/user_books/${encodeURIComponent(phraseBookId)}/learning/record`,

      ).catch(() => null);

    }

    if (requestId !== hydrateRequest) return;

    renderCurrentBook(current, statuses, ratios);

    if (intelligentStatus && typeof intelligentStatus.status !== 'undefined') {

      intelligentOn = Number(intelligentStatus.status) === 1;

      applyIntelligent(intelligentOn);

    }

    renderPhrase(phraseCurrent, phraseRecord, phraseCurrent);

    libraryLoading = false;

    libraryPage = 1;

    libraryTotal = 0;

    await loadLibrary(true);

    if (requestId !== hydrateRequest) return;

    ShanbayApi.markSource('api');

  } catch (error) {

    if (requestId !== hydrateRequest) return;

    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });

    console.warn('book plan live API unavailable', error.status || error.message);

    void 0;

  }

}



hydrateLive();





  return () => {

    environment.cleanup();

    try { speedWordsSuccessAnimation?.destroy?.(); } catch {}

  };

}

