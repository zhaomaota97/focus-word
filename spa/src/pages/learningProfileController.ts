// Generated from the reverse-engineered learning-profile.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface LearningProfileControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountLearningProfileController(root: HTMLElement, controllerOptions: LearningProfileControllerOptions): () => void {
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

const profileParams = new URLSearchParams(location.search);
const profileEntryFrom = profileParams.get('from') || 'from_mine';
const identityQuestion = document.querySelector('#identityQuestion');
const identityGrid = document.querySelector('#identityGrid');
const goalQuestion = document.querySelector('#goalQuestion');
const goalContainer = document.querySelector('#goalContainer');
const otherSkillsQuestion = document.querySelector('#otherSkillsQuestion');
const otherSkills = document.querySelector('#otherSkills');
const targetYearSection = document.querySelector('#targetYearSection');
const targetYearQuestion = document.querySelector('#targetYearQuestion');
const targetYearOptions = document.querySelector('#targetYearOptions');
const countdownQuestion = document.querySelector('#countdownQuestion');
const deadlineDisplay = document.querySelector('#deadlineDisplay');
const deadlineInput = document.querySelector('#deadlineInput');
const deadlineSet = document.querySelector('#deadlineSet');
const saveButton = document.querySelector('#saveButton');
const toast = document.querySelector('#profileToast');
let toastTimer = 0;
let choices = null;
let profile = null;
let state = {
  identity: 0,
  goal: 0,
  otherSkills: new Set(),
  goalDeadline: '',
  goalTargetYear: '',
  targetOptions: [],
};

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function allGoalGroups() {
  return choices?.goal?.choices || [];
}

function goalGroupForSubgoal(key) {
  return allGoalGroups().find((group) => (group.sub || []).some((item) => Number(item.key) === Number(key)));
}

function selectedGoalGroup() {
  return goalGroupForSubgoal(state.goal);
}

function targetQuestionForGoal() {
  return (choices?.goal_target_year_question_and_choices || []).find((item) => Number(item.goal_key) === Number(state.goal));
}

function dateOnly(value) {
  return String(value || '').slice(0, 10);
}

function displayDeadline() {
  deadlineDisplay.textContent = dateOnly(state.goalDeadline) || '--';
  deadlineInput.value = dateOnly(state.goalDeadline);
}

function updateSaveState() {
  const requiresTarget = !targetYearSection.hidden && !state.goalTargetYear;
  saveButton.disabled = !state.identity || !state.goal || requiresTarget;
}

function renderIdentity() {
  identityQuestion.textContent = choices?.identity?.question || '你现在是';
  identityGrid.replaceChildren(...(choices?.identity?.choices || []).map((item) => {
    const button = el('button', 'identity-card');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(Number(item.key) === Number(state.identity)));
    button.setAttribute('aria-label', item.name || '');
    button.dataset.key = String(item.key);
    const image = el('img');
    image.src = item.identity_url || item.identity_icon_url || '';
    image.alt = item.name || '';
    button.append(image);
    button.addEventListener('click', () => {
      state.identity = Number(item.key);
      renderIdentity();
      updateSaveState();
    });
    return button;
  }));
}

function renderGoals() {
  goalQuestion.textContent = choices?.goal?.question || '你当前的学习目标';
  const selectedGroup = selectedGoalGroup();
  goalContainer.replaceChildren(...allGoalGroups().map((group) => {
    const card = el('article', `goal-card${selectedGroup === group ? ' is-selected' : ''}`);
    const head = el('button', 'goal-card__head');
    head.type = 'button';
    head.setAttribute('aria-pressed', String(selectedGroup === group));
    head.append(el('span', 'goal-card__title', group.name || ''));
    const status = el('img', 'goal-card__status');
    status.src = `/apk-resources/res/drawable-xxhdpi/biz_words_icon_goal_${selectedGroup === group ? 'selected' : 'unselected'}.png`;
    status.alt = '';
    head.append(status);
    head.addEventListener('click', () => {
      const current = selectedGoalGroup();
      if (current === group) return;
      state.goal = Number(group.sub?.[0]?.key || 0);
      renderGoals();
      renderTargetYears();
      updateSaveState();
    });
    card.append(head);
    if (selectedGroup === group && group.sub?.length) {
      const subs = el('div', 'goal-subgoals');
      group.sub.forEach((item) => {
        const chip = el('button', `goal-chip${Number(item.key) === Number(state.goal) ? ' is-selected' : ''}`, item.name || '');
        chip.type = 'button';
        chip.setAttribute('aria-pressed', String(Number(item.key) === Number(state.goal)));
        chip.addEventListener('click', () => {
          state.goal = Number(item.key);
          renderGoals();
          renderTargetYears();
          updateSaveState();
        });
        subs.append(chip);
      });
      card.append(subs);
    }
    return card;
  }));
}

function renderOtherSkills() {
  otherSkillsQuestion.textContent = choices?.other_skill?.question || '除了英语，你还希望点亮哪些技能?';
  otherSkills.replaceChildren(...(choices?.other_skill?.choices || []).map((item) => {
    const key = Number(item.key);
    const chip = el('button', `skill-chip${state.otherSkills.has(key) ? ' is-selected' : ''}`, item.name || '');
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(state.otherSkills.has(key)));
    chip.addEventListener('click', () => {
      if (state.otherSkills.has(key)) state.otherSkills.delete(key);
      else state.otherSkills.add(key);
      renderOtherSkills();
    });
    return chip;
  }));
}

function renderTargetYears() {
  const question = targetQuestionForGoal();
  state.targetOptions = question?.choices || [];
  targetYearSection.hidden = !question;
  if (!question) {
    state.goalTargetYear = '';
    updateSaveState();
    return;
  }
  targetYearQuestion.textContent = question.question || '';
  const availableYears = new Set(state.targetOptions.map((item) => String(item.goal_target_year || '')));
  if (!availableYears.has(String(state.goalTargetYear || ''))) state.goalTargetYear = '';
  targetYearOptions.replaceChildren(...state.targetOptions.map((item) => {
    const selected = String(item.goal_target_year || '') !== '' && String(item.goal_target_year) === String(state.goalTargetYear);
    const button = el('button', `target-option${selected ? ' is-selected' : ''}`, item.name || '');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(selected));
    button.addEventListener('click', () => {
      state.goalTargetYear = String(item.goal_target_year || '');
      if (item.default_goal_deadline) state.goalDeadline = String(item.default_goal_deadline);
      displayDeadline();
      renderTargetYears();
      updateSaveState();
    });
    return button;
  }));
  updateSaveState();
}

function renderAll() {
  renderIdentity();
  renderGoals();
  renderOtherSkills();
  renderTargetYears();
  countdownQuestion.textContent = choices?.goal_deadline?.question || '目标倒计时';
  displayDeadline();
  updateSaveState();
}

function buildPayload() {
  const payload = {
    identity: Number(state.identity),
    goal: Number(state.goal),
    other_skills: [...state.otherSkills],
  };
  if (state.goalDeadline) payload.goal_deadline = state.goalDeadline;
  if (state.goalTargetYear) payload.goal_target_year = state.goalTargetYear;
  return payload;
}

async function saveProfile() {
  saveButton.disabled = true;
  try {
    const result = await ShanbayApi.request('/wordslearning/user_profiles', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(buildPayload()),
    });
    const tagId = String(result?.tag_id || result?.tagId || '');
    document.documentElement.dataset.profileTagId = tagId;
    ShanbayApi.markSource('api');
    showToast('保存成功');
    const transitionTagNames = { bbohes: '考研', zkvse: '四级', ksxwl: '六级' };
    window.setTimeout(() => {
      if (!['from_new_user', 'from_book'].includes(profileEntryFrom)) {
        document.documentElement.dataset.profileTransition = 'mine';
        location.href = './mine.html';
        return;
      }
      const isPrimaryRouter = tagId === 'wbqei';
      document.documentElement.dataset.profileTransition = isPrimaryRouter ? 'primary-smart-book' : 'recommend-question';
      const url = new URL(isPrimaryRouter ? './primary-smart-book.html' : './recommend-question.html', location.href);
      url.searchParams.set('tag_id', tagId);
      url.searchParams.set('tag_name', transitionTagNames[tagId] || (isPrimaryRouter ? '\u5c0f\u5b66' : '\u667a\u80fd\u8bcd\u4e66\u63a8\u8350'));
      if (isPrimaryRouter) url.searchParams.set('can_skip', '1');
      location.href = url;
    }, 600);
  } catch (error) {
    void 0;
  } finally {
    updateSaveState();
  }
}

async function boot() {
  ShanbayApi.markSource('loading');
  [profile, choices] = await Promise.all([
    ShanbayApi.get('/wordslearning/user_profiles'),
    ShanbayApi.get('/wordslearning/user_profiles/choices'),
  ]);
  state.identity = Number(profile?.identity?.key || 0);
  state.goal = Number(profile?.goal?.key || 0);
  state.otherSkills = new Set((profile?.other_skills || []).map(Number));
  state.goalDeadline = profile?.goal_deadline || '';
  state.goalTargetYear = profile?.goal_target_year || '';
  renderAll();
  ShanbayApi.markSource('api');
}

deadlineSet.addEventListener('click', () => {
  if (typeof deadlineInput.showPicker === 'function') deadlineInput.showPicker();
  else deadlineInput.focus();
});
deadlineInput.addEventListener('change', () => {
  if (!deadlineInput.value) return;
  state.goalDeadline = `${deadlineInput.value}T00:00:00.000000+08:00`;
  displayDeadline();
});
saveButton.addEventListener('click', saveProfile);
document.querySelector('#skipButton').addEventListener('click', () => {
  location.href = './book-tag.html';
});

boot().catch((error) => {
  ShanbayApi.markSource('unavailable', { reason: error.message });
  void 0;
});

  return () => {
    environment.cleanup();
  };
}
