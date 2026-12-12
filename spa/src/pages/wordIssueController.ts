// Direct port of WordIssueActivityV2 and its v2 issue layouts.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WordIssueControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWordIssueController(root: HTMLElement, controllerOptions: WordIssueControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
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
  const word = params.get('word') || 'apple';
  const vocabularyId = params.get('vocabId') || '';
  const dictionaryId = params.get('dictId') || '';
  const wordNode = document.querySelector('#issueWord');
  const submit = document.querySelector('#issueSubmit');
  const failed = document.querySelector('#issueSubmitFailed');
  const success = document.querySelector('#issueSubmitSuccess');
  const sections = [...document.querySelectorAll('[data-issue-section]')];
  let submitting = false;

  wordNode.textContent = word;

  function selectedIssue(section) {
    const radio = section.querySelector('.word-issue-radio.is-selected');
    if (!radio) return null;
    const input = section.querySelector('textarea');
    const comment = input.value.trim();
    if (!comment) return null;
    return {
      section: section.dataset.issueSection,
      reason: radio.dataset.reason,
      reasonCode: radio.dataset.reasonCode || '',
      comment,
    };
  }

  function syncSubmit() {
    submit.disabled = submitting || !sections.some((section) => Boolean(selectedIssue(section)));
  }

  sections.forEach((section) => {
    const toggle = section.querySelector('[data-issue-toggle]');
    const form = section.querySelector('.word-issue-form');
    const indicator = toggle.querySelector('img');
    toggle.addEventListener('click', () => {
      const open = form.hidden;
      form.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      indicator.src = open
        ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_issue_active_v2.webp'
        : '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_issue_inactive_v2.webp';
    });

    const radios = [...section.querySelectorAll('.word-issue-radio')];
    const inputWrap = section.querySelector('.word-issue-input');
    const input = section.querySelector('textarea');
    const counter = section.querySelector('[data-android-id$="input_area_indicator"]');
    radios.forEach((radio) => {
      radio.addEventListener('click', () => {
        radios.forEach((item) => {
          const selected = item === radio;
          item.classList.toggle('is-selected', selected);
          item.setAttribute('aria-checked', String(selected));
          item.querySelector('img').src = selected
            ? '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_issue_radio_select_new.webp'
            : '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_issue_radio_unselect_new.webp';
        });
        inputWrap.hidden = false;
        input.focus();
        syncSubmit();
      });
    });
    input.addEventListener('input', () => {
      if (input.value.length > 140) input.value = input.value.slice(0, 140);
      counter.textContent = `${input.value.length}/140\u5b57`;
      syncSubmit();
    });
  });

  async function submitIssue() {
    if (submitting) return;
    const issue = sections.map(selectedIssue).find(Boolean);
    if (!issue) return;
    submitting = true;
    submit.disabled = true;
    submit.dataset.submitting = 'true';
    try {
      if (issue.section === 'report') {
        await apiJSON('/abc/report', {
          method: 'POST',
          headers: { 'content-type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ dictionaryId, reason: Number(issue.reasonCode), vocabId: vocabularyId }),
        }, 10000);
      } else {
        await apiJSON('/abc/feedbacks/vocabulary', {
          method: 'POST',
          headers: { 'content-type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({
            comment: issue.comment,
            dictionaryIds: dictionaryId ? [dictionaryId] : [],
            reason: issue.reason,
            vocabularyId,
          }),
        }, 10000);
      }
      success.hidden = false;
    } catch {
      failed.hidden = false;
    } finally {
      submitting = false;
      submit.dataset.submitting = 'false';
      syncSubmit();
    }
  }

  async function apiJSON(path, init = {}, timeout = 10000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(`/shanbay-api${path}`, { ...init, signal: controller.signal, cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) throw new Error(String(response.status));
      return await response.json().catch(() => ({}));
    } finally {
      window.clearTimeout(timer);
    }
  }

  submit.addEventListener('click', submitIssue);
  document.querySelector('#issueSubmitFailedClose').addEventListener('click', () => { failed.hidden = true; });
  document.querySelector('#issueSubmitSuccessClose').addEventListener('click', () => { success.hidden = true; });
  document.querySelector('#wordIssueBack').addEventListener('click', (event) => {
    event.preventDefault();
    history.back();
  });

  syncSubmit();

  return () => environment.cleanup();
}
