// Generated from the reverse-engineered teenager-lock.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface TeenagerLockControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountTeenagerLockController(root: HTMLElement, controllerOptions: TeenagerLockControllerOptions): () => void {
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

const mode = new URLSearchParams(location.search).get('mode') || 'open';
const unlockBiz = new URLSearchParams(location.search).get('biz') || '';
const hint = new URLSearchParams(location.search).get('hint') || '请输入密码进行验证';
const passwordHeader = document.querySelector('#passwordHeader');
const unlockHeader = document.querySelector('#unlockHeader');
const unlockHint = document.querySelector('#unlockHint');
const pwSetTitle = document.querySelector('#pwSetTitle');
const pwConfirmTitle = document.querySelector('#pwConfirmTitle');
const pwEnterTitle = document.querySelector('#pwEnterTitle');
const footerSet = document.querySelector('#footerSet');
const footerClose = document.querySelector('#footerClose');
const forgetPassword = document.querySelector('#forgetPassword');
const toast = document.querySelector('#lockToast');
const pins = [...document.querySelectorAll('.teen-lock__pin input')];
let stage = 'set';
let firstPin = '';
let completed = false;
let toastTimer = 0;

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function showPasswordHeader(which) {
  passwordHeader.hidden = false;
  unlockHeader.hidden = true;
  pwSetTitle.hidden = which !== 'set';
  pwConfirmTitle.hidden = which !== 'confirm';
  pwEnterTitle.hidden = which !== 'enter';
}

function showUnlockHeader() {
  passwordHeader.hidden = true;
  unlockHeader.hidden = false;
  unlockHint.textContent = hint;
}

function showOpenFooter() {
  footerSet.hidden = false;
  footerClose.hidden = true;
  forgetPassword.hidden = true;
}

function showCloseFooter() {
  footerSet.hidden = true;
  footerClose.hidden = false;
  forgetPassword.hidden = false;
}

function collectPin() {
  return pins.map((input) => input.value).join('');
}

function clearPin() {
  pins.forEach((input) => { input.value = ''; });
  completed = false;
  pins[0].focus();
}

function focusIndex(index) {
  const next = pins[Math.max(0, Math.min(index, pins.length - 1))];
  next.focus();
  next.select();
}

function finishOpen(password) {
  YoungState.setPassword(password);
  YoungState.setEnabled(true);
  location.href = './young-home.html?result=opened';
}

function finishClose(password) {
  if (!YoungState.passwordMatches(password)) {
    showToast('密码错误，请重新输入');
    completed = false;
    return;
  }
  YoungState.setEnabled(false);
  location.href = './young-home.html?result=closed';
}

function finishUnlock(password) {
  if (!YoungState.passwordMatches(password)) {
    showToast('密码错误，请重新输入');
    completed = false;
    return;
  }
  if (unlockBiz === 'teen_time_limit') YoungState.exemptTimeLimitForToday();
  if (history.length > 1) history.back();
  else location.href = './index.html';
}

function onPinComplete() {
  if (completed) return;
  const password = collectPin();
  if (password.length !== 4) return;
  completed = true;
  if (mode === 'open') {
    if (stage === 'set') {
      firstPin = password;
      stage = 'confirm';
      showPasswordHeader('confirm');
      clearPin();
      return;
    }
    if (password !== firstPin) {
      showToast('密码不一致，请重新输入');
      completed = false;
      return;
    }
    finishOpen(password);
    return;
  }
  if (mode === 'close') {
    finishClose(password);
    return;
  }
  finishUnlock(password);
}

pins.forEach((input, index) => {
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(-1);
    completed = false;
    if (input.value && index < pins.length - 1) focusIndex(index + 1);
    if (collectPin().length === 4) onPinComplete();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Backspace' && !input.value && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
      pins[index - 1].value = '';
      completed = false;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      onPinComplete();
    }
  });
  input.addEventListener('focus', () => input.select());
});

document.querySelector('#lockBack').addEventListener('click', () => {
  if (history.length > 1) history.back();
  else location.href = './young-home.html';
});

async function initialize() {
  try { await YoungState.ready; } catch {}
  if (mode === 'open') {
    stage = 'set';
    showPasswordHeader('set');
    showOpenFooter();
  } else if (mode === 'close') {
    if (!YoungState.enabled()) {
      location.replace('./young-home.html');
      return;
    }
    showPasswordHeader('enter');
    showCloseFooter();
  } else {
    if (!YoungState.enabled()) {
      location.replace('./young-home.html');
      return;
    }
    showUnlockHeader();
    showCloseFooter();
  }
  requestAnimationFrame(() => pins[0].focus());
}

initialize();
  return () => {
    environment.cleanup();
  };
}
