// Generated from the reverse-engineered recommend-question.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface RecommendQuestionControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountRecommendQuestionController(root: HTMLElement, controllerOptions: RecommendQuestionControllerOptions): () => void {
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
const questionContainer = document.querySelector('#questionContainer');
const generateButton = document.querySelector('#recommendGenerate');
const resultView = document.querySelector('#recommendResult');
const skipButton = document.querySelector('#recommendSkip');
const toast = document.querySelector('#recommendToast');
let wrappers = new Map();
let answers = [];
let currentQuestionId = '';
let result = null;
let toastTimer = 0;
let submitting = false;

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function choiceNode(question, choice) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'question-choice';
  button.dataset.style = String(question.style || 1);
  button.dataset.questionId = question.id || '';
  button.dataset.choiceId = choice.id || '';
  const style = Number(question.style || 1);
  if (style === 2 && choice.cover_url) {
    const img = document.createElement('img');
    img.src = choice.cover_url;
    img.alt = '';
    button.append(img);
  } else if (style === 3) {
    const img = document.createElement('img');
    img.src = choice.icon_unselected_url || choice.icon_selected_url || '';
    img.alt = '';
    img.dataset.unselected = choice.icon_unselected_url || '';
    img.dataset.selected = choice.icon_selected_url || '';
    button.append(img);
  }
  const copy = document.createElement('span');
  copy.className = 'question-choice-copy';
  const name = document.createElement('strong');
  name.textContent = choice.name || '';
  const detail = document.createElement('small');
  detail.textContent = choice.description || '';
  copy.append(name);
  if (detail.textContent) copy.append(detail);
  button.append(copy);
  button.addEventListener('click', () => selectChoice(question, choice, button));
  return button;
}

function appendQuestion(questionId) {
  const wrapper = wrappers.get(questionId);
  if (!wrapper) {
    showGenerate();
    return;
  }
  currentQuestionId = questionId;
  const question = wrapper.question || {};
  const card = document.createElement('section');
  card.className = 'question-card';
  card.dataset.questionId = question.id || '';
  const title = document.createElement('h2');
  title.textContent = question.name || '';
  card.append(title);
  if (question.description) {
    const description = document.createElement('p');
    description.textContent = question.description;
    card.append(description);
  }
  const choices = document.createElement('div');
  choices.className = 'question-choices';
  (wrapper.choices || []).forEach((choice) => choices.append(choiceNode(question, choice)));
  card.append(choices);
  questionContainer.append(card);
  requestAnimationFrame(() => card.scrollIntoView({ behavior: 'smooth', block: 'end' }));
}

function showGenerate() {
  generateButton.hidden = false;
  generateButton.disabled = false;
}

function selectChoice(question, choice, button) {
  if (answers.some((answer) => answer.question_id === question.id)) return;
  answers.push({ question_id: question.id, choice_id: choice.id });
  button.closest('.question-card')?.querySelectorAll('.question-choice').forEach((node) => {
    node.disabled = true;
    node.classList.toggle('is-selected', node === button);
    const img = node.querySelector('img[data-selected]');
    if (img && node === button) img.src = img.dataset.selected || img.src;
  });
  const nextId = choice.next_question_id;
  if (nextId && wrappers.has(nextId) && !answers.some((answer) => answer.question_id === nextId)) {
    setTimeout(() => appendQuestion(nextId), 180);
  } else {
    showGenerate();
  }
}

function renderResult(payload) {
  result = payload || {};
  const book = result.material_book || {};
  questionContainer.hidden = true;
  skipButton.hidden = true;
  generateButton.hidden = true;
  resultView.hidden = false;
  document.querySelector('#recommendCover').src = book.icon_url || '';
  document.querySelector('#recommendCover').alt = book.name || '';
  document.querySelector('#recommendBookName').textContent = book.name || '';
  document.querySelector('#recommendDescription').textContent = result.description || book.description || '';
  document.querySelector('#recommendExt').textContent = book.ext_example_name || '';
  document.querySelector('#recommendCount').textContent = book.total_count ? `${book.total_count}\u8bcd` : '';
  document.querySelector('#recommendSource').textContent = result.source_name || '';
  const feature = result.feature_url || {};
  const featureUrl = matchMedia('(prefers-color-scheme: dark)').matches ? (feature.night || feature.day) : (feature.day || feature.night);
  const featureImage = document.querySelector('#recommendFeature');
  featureImage.hidden = !featureUrl;
  if (featureUrl) featureImage.src = featureUrl;
  document.documentElement.dataset.recommendedBookId = book.id || '';
  resultView.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function generateRecommendation() {
  if (submitting || !answers.length) return;
  submitting = true;
  generateButton.disabled = true;
  try {
    const payload = await ShanbayApi.request('/wordsapp/material_books/recommend_questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ data: answers }),
    });
    ShanbayApi.markSource('api');
    renderResult(payload);
  } catch (error) {
    void 0;
  } finally {
    submitting = false;
    generateButton.disabled = false;
  }
}

async function boot() {
  if (!tagId) {
    void 0;
    return;
  }
  ShanbayApi.markSource('loading');
  try {
    const payload = await ShanbayApi.get('/wordsapp/material_books/recommend_questions', { tag_id: tagId });
    wrappers = new Map((payload.question_with_choice || []).map((item) => [item.question?.id, item]));
    document.documentElement.dataset.firstQuestionId = payload.first_question_id || '';
    if (!payload.first_question_id || !wrappers.has(payload.first_question_id)) throw new Error('\u63a8\u8350\u95ee\u9898\u4e3a\u7a7a');
    appendQuestion(payload.first_question_id);
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
    void 0;
  }
}

document.querySelector('#recommendBack').addEventListener('click', () => history.back());
skipButton.addEventListener('click', () => {
  location.href = `./book-store.html?tag=${encodeURIComponent(tagId)}`;
});
generateButton.addEventListener('click', generateRecommendation);
document.querySelector('#recommendAdd').addEventListener('click', () => {
  const book = result?.material_book;
  if (!book?.id) {
    void 0;
    return;
  }
  sessionStorage.setItem('shanbei:book-task-selected-book', JSON.stringify(book));
  location.href = `./book-task.html?book=${encodeURIComponent(book.id)}`;
});
boot();

  return () => {
    environment.cleanup();
  };
}
