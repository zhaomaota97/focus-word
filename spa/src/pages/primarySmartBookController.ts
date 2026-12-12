// Generated from the reverse-engineered primary-smart-book.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PrimarySmartBookControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPrimarySmartBookController(root: HTMLElement, controllerOptions: PrimarySmartBookControllerOptions): () => void {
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
const tagId = params.get('tag_id') || '';
const tagName = params.get('tag_name') || '';
const canSkip = params.get('can_skip') !== '0';
const stillNoBook = params.get('still_no_book') === '1';
const content = document.querySelector('#primaryContent');
const toast = document.querySelector('#primaryToast');
const skipButton = document.querySelector('#primarySkip');
const exitOverlay = document.querySelector('#primaryExitOverlay');
const exitOptions = document.querySelector('#primaryExitOptions');
const exitBookName = document.querySelector('#primaryExitBookName');
const exitSubmit = document.querySelector('#primaryExitSubmit');
const EXIT_REASONS = ['找不到我用的教材版本', '想要的书这里没有', '不知道该选哪本', '只是随便看看'];
let plan = null;
let catalog = null;
let details = new Map();
let stack = [{ type: 'scenes' }];
let exitReason = '';
let toastTimer = 0;
let selecting = false;

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function value(object, snake, camel = '') {
  return object?.[snake] ?? (camel ? object?.[camel] : undefined);
}

function normalizePlan(payload) {
  const wrappers = Array.isArray(payload?.question_with_choice)
    ? payload.question_with_choice
    : (Array.isArray(payload?.questionWithChoice) ? payload.questionWithChoice : []);
  const questions = new Map();
  wrappers.forEach((wrapper) => {
    const question = wrapper?.question || {};
    const questionId = String(question.id || '');
    if (!questionId) return;
    const choices = (Array.isArray(wrapper.choices) ? wrapper.choices : []).map((choice) => ({
      id: String(choice.id || ''),
      name: String(choice.name || ''),
      description: String(choice.description || ''),
      coverUrl: String(value(choice, 'cover_url', 'coverUrl') || ''),
      label: String(choice.label || ''),
      nextQuestionId: String(value(choice, 'next_question_id', 'nextQuestionId') || ''),
      materialBookId: String(value(choice, 'material_book_id', 'materialBookId') || ''),
      version: String(choice.version || ''),
      wordCount: value(choice, 'word_count', 'wordCount'),
      coins: choice.coins,
    })).filter((choice) => choice.id);
    if (choices.length) {
      questions.set(questionId, {
        id: questionId,
        name: String(question.name || ''),
        description: String(question.description || ''),
        style: Number(question.style || 0),
        choices,
      });
    }
  });
  const firstQuestionId = String(value(payload, 'first_question_id', 'firstQuestionId') || '');
  if (!firstQuestionId || !questions.has(firstQuestionId)) return null;
  for (const question of questions.values()) {
    for (const choice of question.choices) {
      if (choice.nextQuestionId && !questions.has(choice.nextQuestionId)) return null;
    }
  }
  return { firstQuestionId, questions };
}

function isLeaf(choice) {
  return !choice.nextQuestionId;
}

function isSelectableLeaf(choice) {
  return isLeaf(choice) && Boolean(choice.materialBookId);
}

function leafBookIds(choice, depth = 0) {
  if (!choice || depth > 8) return [];
  if (choice.materialBookId) return [choice.materialBookId];
  const next = plan.questions.get(choice.nextQuestionId);
  if (!next) return [];
  return next.choices.flatMap((child) => leafBookIds(child, depth + 1));
}

function routeFor(sceneChoice) {
  const next = plan.questions.get(sceneChoice.nextQuestionId);
  switch (next?.name || '') {
    case '剑桥': return 'CAMBRIDGE';
    case '孩子几年级？': return 'TEXTBOOK';
    case '小学词汇书': return 'VOCAB';
    case '新概念 / 课外书': return 'EXTRACURRICULAR';
    default: return 'EXTRACURRICULAR';
  }
}

function gradeFromTitle(title) {
  const index = [...String(title || '')].findIndex((char) => '一二三四五六'.includes(char));
  return index < 0 ? 0 : '一二三四五六'.indexOf([...String(title)][index]) + 1;
}

function bookFromChoice(choice, answerPath, extra = {}) {
  return {
    id: choice.materialBookId || choice.id,
    title: choice.name,
    coverUrl: choice.coverUrl,
    description: choice.description,
    badge: choice.label || '',
    version: choice.version || choice.name,
    answerPath,
    ...extra,
  };
}

function buildCatalog() {
  const first = plan.questions.get(plan.firstQuestionId);
  const result = {
    scenes: [], grades: [], versions: [], versionsById: new Map(),
    vocabulary: { id: 'primary_vocabulary', title: '小学词汇书', helper: '', books: [] },
    cambridge: { id: 'cambridge', title: '剑桥', helper: '', books: [] },
    series: [], seriesBooks: new Map(),
  };
  first.choices.forEach((sceneChoice) => {
    const route = routeFor(sceneChoice);
    const basePath = [[first.id, sceneChoice.id]];
    result.scenes.push({
      id: sceneChoice.id, title: sceneChoice.name, subtitle: sceneChoice.description,
      route, coverBookIds: leafBookIds(sceneChoice),
    });
    const next = plan.questions.get(sceneChoice.nextQuestionId);
    if (!next) return;
    if (route === 'TEXTBOOK') {
      next.choices.forEach((gradeChoice) => {
        if (!result.grades.some((grade) => grade.id === gradeChoice.id)) {
          result.grades.push({ id: gradeChoice.id, title: gradeChoice.name, grade: gradeFromTitle(gradeChoice.name) });
        }
        const gradePath = [...basePath, [next.id, gradeChoice.id]];
        const termQuestion = plan.questions.get(gradeChoice.nextQuestionId);
        if (!termQuestion) return;
        termQuestion.choices.forEach((termChoice) => {
          if (!['first', 'second'].includes(termChoice.description)) return;
          const termPath = [...gradePath, [termQuestion.id, termChoice.id]];
          const versionQuestion = plan.questions.get(termChoice.nextQuestionId);
          if (!versionQuestion) return;
          versionQuestion.choices.filter(isSelectableLeaf).forEach((versionChoice) => {
            const versionId = versionChoice.version || versionChoice.name;
            if (!result.versionsById.has(versionId)) {
              const version = {
                id: versionId, title: versionId, badge: versionChoice.label || '', books: [],
              };
              result.versionsById.set(versionId, version);
              result.versions.push(version);
            }
            const version = result.versionsById.get(versionId);
            version.books.push(bookFromChoice(
              versionChoice,
              [...termPath, [versionQuestion.id, versionChoice.id]],
              { gradeId: gradeChoice.id, term: termChoice.description },
            ));
          });
        });
      });
      return;
    }
    if (route === 'VOCAB' || route === 'CAMBRIDGE') {
      const target = route === 'VOCAB' ? result.vocabulary : result.cambridge;
      target.title = next.name || target.title;
      target.books = next.choices.filter(isSelectableLeaf).map((choice) => bookFromChoice(
        choice, [...basePath, [next.id, choice.id]], { gradeId: null, term: null },
      ));
      return;
    }
    next.choices.forEach((seriesChoice) => {
      const seriesPath = [...basePath, [next.id, seriesChoice.id]];
      const bookQuestion = plan.questions.get(seriesChoice.nextQuestionId);
      if (!bookQuestion) return;
      const books = bookQuestion.choices.filter(isSelectableLeaf).map((choice) => bookFromChoice(
        choice, [...seriesPath, [bookQuestion.id, choice.id]], { gradeId: null, term: null },
      ));
      const series = {
        id: seriesChoice.id, title: seriesChoice.name, volumeCount: books.length,
        coverBookIds: books.map((book) => book.id), books,
      };
      result.series.push(series);
      result.seriesBooks.set(series.id, {
        id: `series.${series.id}`, title: seriesChoice.name, helper: '', notice: '', books,
      });
    });
  });
  result.versions = [...result.versionsById.values()];
  return result;
}

function allBookIds() {
  if (!catalog) return [];
  return [...new Set([
    ...catalog.vocabulary.books.map((book) => book.id),
    ...catalog.cambridge.books.map((book) => book.id),
    ...catalog.versions.flatMap((version) => version.books.map((book) => book.id)),
    ...catalog.series.flatMap((series) => series.books.map((book) => book.id)),
  ].filter(Boolean))];
}

async function loadBookDetails() {
  const ids = allBookIds();
  const results = await Promise.allSettled(ids.map((id) => ShanbayApi.get(`/wordsapp/material_books/${encodeURIComponent(id)}`)));
  results.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value) details.set(ids[index], result.value);
  });
}

function detailFor(bookId) {
  return details.get(String(bookId || '')) || null;
}

function coverFor(bookId) {
  return detailFor(bookId)?.icon_url || '';
}

function appendBookCard(parent, book) {
  const detail = detailFor(book.id) || {};
  const card = el('button', 'primary-book-card');
  card.type = 'button';
  card.dataset.bookId = book.id;
  const image = el('img');
  image.src = detail.icon_url || book.coverUrl || '/apk-resources/res/drawable-xxhdpi/biz_words_study_tab_phrase.webp';
  image.alt = book.title || '';
  const info = el('div', 'primary-book-info');
  info.append(el('strong', '', detail.name || book.title || '--'));
  if (book.badge) info.append(el('em', 'primary-book-badge', book.badge));
  info.append(el('small', '', detail.description || book.description || ''));
  const count = Number(detail.total_count || detail.word_count || 0);
  info.append(el('span', '', count ? `${count} 词` : (Number(detail.coins || 0) > 0 ? `${detail.coins} 贝壳` : '')));
  card.append(image, info);
  card.addEventListener('click', () => selectBook(book));
  parent.append(card);
}

function renderScenes() {
  content.replaceChildren();
  content.append(el('h2', 'primary-picker-title', '正在学习的单词'));
  catalog.scenes.forEach((scene) => {
    const card = el('button', 'primary-scene-card');
    card.type = 'button';
    card.dataset.sceneId = scene.id;
    const covers = el('div', 'primary-scene-covers');
    const ids = scene.coverBookIds.slice(0, 3);
    if (!ids.length) ids.push('');
    ids.forEach((id) => {
      const image = el('img');
      image.src = coverFor(id) || '/apk-resources/res/drawable-xxhdpi/biz_words_study_tab_phrase.webp';
      image.alt = '';
      covers.append(image);
    });
    const copy = el('div', 'primary-scene-copy');
    copy.append(el('strong', '', scene.title || '--'));
    if (scene.subtitle) copy.append(el('span', '', scene.subtitle));
    copy.append(el('i', '', `${scene.coverBookIds.length} 本词书`));
    card.append(covers, copy);
    card.addEventListener('click', () => openScene(scene));
    content.append(card);
  });
  const links = el('div', 'primary-text-links');
  const junior = el('button', '', '我要看初中的书');
  junior.type = 'button';
  junior.addEventListener('click', () => { location.href = './book-store.html?tag=xbxai'; });
  const all = el('button', '', '全部小学词书');
  all.type = 'button';
  all.addEventListener('click', () => { location.href = './book-store.html?tag=wnvxe'; });
  links.append(junior, all);
  content.append(links);
}

function openScene(scene) {
  if (scene.route === 'TEXTBOOK') return push({ type: 'grades' });
  if (scene.route === 'VOCAB') return push({ type: 'books', list: catalog.vocabulary });
  if (scene.route === 'CAMBRIDGE') return push({ type: 'books', list: catalog.cambridge });
  return push({ type: 'series' });
}

function openGrade(grade) {
  push({ type: 'versions', gradeId: grade.id });
}

function openSeries(series) {
  push({ type: 'books', list: catalog.seriesBooks.get(series.id) });
}

function renderGrades() {
  content.replaceChildren(el('h2', 'primary-picker-title', '目前几年级？'));
  const grid = el('div', 'primary-grade-grid');
  catalog.grades.forEach((grade) => {
    const tile = el('button', 'primary-grade-tile', grade.title || `一年级`);
    tile.type = 'button';
    tile.dataset.gradeId = grade.id;
    tile.addEventListener('click', () => openGrade(grade));
    grid.append(tile);
  });
  content.append(grid);
}

function renderVersions(screen) {
  content.replaceChildren(el('h2', 'primary-picker-title', '请选择你用的教材版本'));
  const groups = catalog.versions
    .map((version) => ({
      version,
      books: version.books.filter((book) => book.gradeId === screen.gradeId),
    }))
    .filter((group) => group.books.length);
  groups.forEach((group) => {
    const section = el('section', 'primary-version-section');
    const head = el('div', 'primary-version-head');
    head.append(el('strong', '', group.version.title), el('span', '', `${group.books.length} 个版本`));
    section.append(head);
    group.books.forEach((book) => appendBookCard(section, book));
    content.append(section);
  });
  const link = el('button', 'primary-version-link', '找不到我的版本？先背小学通用词汇');
  link.type = 'button';
  link.addEventListener('click', () => push({ type: 'books', list: catalog.vocabulary }));
  content.append(link);
}

function renderSeries() {
  content.replaceChildren(
    el('h2', 'primary-picker-title', '新概念 / 课外书'),
    el('p', 'primary-picker-helper', '请选你用的课外教材，找到对应词书'),
  );
  const grid = el('div', 'primary-series-grid');
  catalog.series.forEach((series) => {
    const card = el('button', 'primary-series-card');
    card.type = 'button';
    card.dataset.seriesId = series.id;
    const covers = el('div', 'primary-series-covers');
    series.coverBookIds.slice(0, 2).forEach((id) => {
      const image = el('img');
      image.src = coverFor(id) || '/apk-resources/res/drawable-xxhdpi/biz_words_study_tab_phrase.webp';
      image.alt = '';
      covers.append(image);
    });
    card.append(covers, el('strong', '', series.title || '--'), el('span', '', `${series.volumeCount} 册`));
    card.addEventListener('click', () => openSeries(series));
    grid.append(card);
  });
  content.append(grid);
}

function renderBooks(screen) {
  content.replaceChildren(el('h2', 'primary-picker-title', screen.list.title || '--'));
  if (screen.list.helper) content.append(el('p', 'primary-picker-helper', screen.list.helper));
  screen.list.books.forEach((book) => appendBookCard(content, book));
  if (!screen.list.books.length) content.append(el('p', 'primary-picker-state', '暂无可选词书'));
}

function render() {
  const screen = stack[stack.length - 1];
  document.documentElement.dataset.primaryScreen = screen.type;
  if (screen.type === 'scenes') renderScenes();
  else if (screen.type === 'grades') renderGrades();
  else if (screen.type === 'versions') renderVersions(screen);
  else if (screen.type === 'series') renderSeries();
  else renderBooks(screen);
  content.scrollTop = 0;
}

function push(screen) {
  stack.push(screen);
  render();
}

async function selectBook(book) {
  if (selecting || !book?.id) return;
  selecting = true;
  void 0;
  try {
    const payload = await ShanbayApi.request('/wordsapp/material_books/recommend_questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ data: book.answerPath.map(([question_id, choice_id]) => ({ question_id, choice_id })) }),
    });
    const material = payload?.material_book;
    if (!material?.id) throw new Error('单词书不可用');
    sessionStorage.setItem('shanbei:book-task-selected-book', JSON.stringify(material));
    const url = new URL('./book-task.html', location.href);
    url.searchParams.set('book', material.id);
    if (stillNoBook) url.searchParams.set('still_no_book', '1');
    location.href = url;
  } catch (error) {
    void 0;
  } finally {
    selecting = false;
  }
}

function openExitSurvey() {
  exitOverlay.hidden = false;
}

function closeExitSurvey() {
  exitOverlay.hidden = true;
}

function navigateBack() {
  if (!exitOverlay.hidden) {
    closeExitSurvey();
    return;
  }
  if (stack.length > 1) {
    stack.pop();
    render();
    return;
  }
  if (canSkip) {
    openExitSurvey();
    return;
  }
  if (history.length > 1) history.back();
  else location.href = './book-plan.html';
}

function goSkip() {
  const url = new URL('./book-store.html', location.href);
  url.searchParams.set('tag', tagId);
  url.searchParams.set('has_no_book', 'true');
  location.href = url;
}

EXIT_REASONS.forEach((reason) => {
  const button = el('button', '', reason);
  button.type = 'button';
  button.addEventListener('click', () => {
    exitReason = reason;
    exitOptions.querySelectorAll('button').forEach((node) => node.classList.toggle('is-selected', node === button));
    exitSubmit.disabled = false;
  });
  exitOptions.append(button);
});

document.querySelector('#primaryBack').addEventListener('click', navigateBack);
skipButton.addEventListener('click', goSkip);
document.querySelector('#primaryExitBackdrop').addEventListener('click', closeExitSurvey);
exitSubmit.addEventListener('click', () => {
  if (!exitReason) return;
  closeExitSurvey();
  if (history.length > 1) history.back();
  else location.href = './book-plan.html';
});
history.replaceState({ ...(history.state || {}), primaryBookSelection: true }, '');

async function boot() {
  if (!tagId) {
    void 0;
    return;
  }
  skipButton.hidden = !canSkip;
  ShanbayApi.markSource('loading');
  try {
    const payload = await ShanbayApi.get('/wordsapp/material_books/recommend_questions', { tag_id: tagId });
    plan = normalizePlan(payload);
    if (!plan) {
      const fallback = new URL('./recommend-question.html', location.href);
      fallback.searchParams.set('tag_id', tagId);
      fallback.searchParams.set('tag_name', tagName);
      location.replace(fallback);
      return;
    }
    catalog = buildCatalog();
    if (!catalog.scenes.length) {
      const fallback = new URL('./recommend-question.html', location.href);
      fallback.searchParams.set('tag_id', tagId);
      fallback.searchParams.set('tag_name', tagName);
      location.replace(fallback);
      return;
    }
    await loadBookDetails();
    render();
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    content.replaceChildren(el('p', 'primary-picker-state', `推荐数据读取失败：${error.message}`));
    void 0;
  }
}

boot();

  return () => {
    environment.cleanup();
  };
}
