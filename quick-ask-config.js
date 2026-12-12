(() => {
  'use strict';
  const MAX_QUESTIONS = 5;
  const CUSTOM_MAX_LENGTH = 10;
  const PASS_STATUS = 20;
  const AUDITING_STATUS = 10;
  const REJECT_STATUS = 30;
  const FAILED_STATUS = 40;
  const SEND_ICON = './apk-resources/res/drawable-xxhdpi/biz_words_study_ai_ask_hot_add_custom.webp';
  const SEND_ACTIVE_ICON = './apk-resources/res/drawable-xxhdpi/biz_words_study_ai_ask_hot_add_custom_active.webp';
  const SEND_LOADING_ICON = './apk-resources/res/drawable-xxhdpi/biz_words_study_ai_ask_send_loading.webp';

  function create(options) {
    const request = options.request;
    const toast = options.toast || (() => {});
    const onChange = options.onChange || (() => {});
    const root = document.querySelector('#quickAskConfigDialog');
    const closeButton = document.querySelector('#quickAskConfigClose');
    const backdrop = document.querySelector('#quickAskConfigBackdrop');
    const myCount = document.querySelector('#quickAskMyCount');
    const myChips = document.querySelector('#quickAskMyChips');
    const hotChips = document.querySelector('#quickAskHotChips');
    const customForm = document.querySelector('#quickAskCustomForm');
    const customInput = document.querySelector('#quickAskCustomInput');
    const customSubmit = customForm.querySelector('button[type="submit"]');
    const customSubmitIcon = customSubmit.querySelector('img');
    let payload = { user_questions: [], hot_questions: [] };
    let busy = false;
    let customLoading = false;

    function userQuestions() {
      return Array.isArray(payload.user_questions) ? payload.user_questions : [];
    }

    function hotQuestions() {
      return Array.isArray(payload.hot_questions) ? payload.hot_questions : [];
    }

    function setBusy(value, showCustomLoading = false) {
      busy = value;
      customLoading = Boolean(value && showCustomLoading);
      customSubmit.disabled = value || !customInput.value.trim();
      customSubmit.classList.toggle('is-loading', customLoading);
      customSubmitIcon.src = customLoading
        ? SEND_LOADING_ICON
        : (customInput.value.trim() ? SEND_ACTIVE_ICON : SEND_ICON);
      customInput.disabled = value;
      myChips.querySelectorAll('button').forEach((button) => { button.disabled = value; });
      hotChips.querySelectorAll('button').forEach((button) => {
        button.disabled = value || userQuestions().length >= MAX_QUESTIONS;
      });
    }

    function render() {
      const values = userQuestions();
      myCount.textContent = `(${values.length}/5)`;
      myChips.replaceChildren(...values.map((item) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ai-quick-config-chip';
        chip.append(document.createTextNode(item.name));
        const remove = document.createElement('b');
        remove.textContent = '\u00d7';
        remove.setAttribute('aria-hidden', 'true');
        chip.append(remove);
        chip.setAttribute('aria-label', `\u5220\u9664${item.name}`);
        chip.addEventListener('click', () => change(1, item.name, false));
        return chip;
      }));
      const selected = new Set(values.map((item) => item.name));
      const available = hotQuestions().filter((question) => !selected.has(question));
      hotChips.replaceChildren(...available.map((question) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ai-quick-hot-chip';
        button.textContent = question;
        button.disabled = busy || values.length >= MAX_QUESTIONS;
        button.addEventListener('click', () => change(0, question, false));
        return button;
      }));
      if (!available.length) {
        const empty = document.createElement('span');
        empty.className = 'ai-quick-config-status';
        empty.textContent = values.length >= MAX_QUESTIONS ? '\u5df2\u8fbe\u5230 5 \u4e2a\u4e0a\u9650' : '\u5df2\u6dfb\u52a0\u6240\u6709\u70ed\u95e8\u63d0\u95ee';
        hotChips.append(empty);
      }
      setBusy(busy);
    }

    async function refresh() {
      const next = await request('wordsapp/vocab_copilot/questions');
      payload = next || { user_questions: [], hot_questions: [] };
      render();
      onChange(payload);
      return payload;
    }

    async function pollQuestionStatus(actionType, question) {
      const deadline = Date.now() + 45000;
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        const result = await request('wordsapp/vocab_copilot/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ action_type: actionType, question }),
        });
        const status = Number(result?.status);
        if (status === PASS_STATUS || status === REJECT_STATUS || status === FAILED_STATUS) return status;
      }
      return FAILED_STATUS;
    }

    async function change(actionType, question, fromCustom) {
      if (busy) {
        toast('处理中，请稍候');
        return;
      }
      const normalized = String(question || '').trim();
      if (!normalized) return;
      if (actionType === 0 && userQuestions().length >= MAX_QUESTIONS) {
        toast('最多添加5个快捷提问');
        return;
      }
      if (actionType === 0 && userQuestions().some((item) => item.name === normalized)) {
        toast('该快捷提问已添加');
        return;
      }
      const showCustomLoading = Boolean(fromCustom && actionType === 0);
      setBusy(true, showCustomLoading);
      try {
        const result = await request('wordsapp/vocab_copilot/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ action_type: actionType, question: normalized }),
        });
        let status = Number(result?.status);
        if (status === AUDITING_STATUS || status === 0) {
          status = await pollQuestionStatus(actionType, normalized);
        }
        if (status === REJECT_STATUS) {
          toast('审核不通过 请依照法律法规合理提问');
        } else if (status === FAILED_STATUS) {
          toast('设置失败，请稍后重试');
        } else if (status === PASS_STATUS || status === undefined) {
          if (fromCustom) customInput.value = '';
          await refresh();
        }
      } catch (error) {
        toast(`设置失败，请稍后重试：${error.message}`);
      } finally {
        setBusy(false, false);
        render();
      }
    }

    async function open(nextPayload) {
      payload = nextPayload || payload;
      root.hidden = false;
      render();
      try {
        await refresh();
      } catch (error) {
        toast(`\u5feb\u6377\u63d0\u95ee\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`);
      }
    }

    function close() {
      if (busy) {
        toast('处理中，请稍候');
        return;
      }
      root.hidden = true;
      customInput.value = '';
      customSubmitIcon.src = SEND_ICON;
    }

    closeButton.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    customInput.maxLength = CUSTOM_MAX_LENGTH;
    customInput.addEventListener('input', () => {
      customInput.value = customInput.value.slice(0, CUSTOM_MAX_LENGTH);
      customSubmit.disabled = busy || !customInput.value.trim();
      if (!busy) customSubmitIcon.src = customInput.value.trim() ? SEND_ACTIVE_ICON : SEND_ICON;
    });
    customForm.addEventListener('submit', (event) => {
      event.preventDefault();
      change(0, customInput.value, true);
    });
    return { open, close, refresh, getPayload: () => payload };
  }

  window.ShanbayQuickAskConfig = { create, MAX_QUESTIONS, CUSTOM_MAX_LENGTH };
})();
