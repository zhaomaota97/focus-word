// Generated from the reverse-engineered add-word.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface AddWordControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountAddWordController(root: HTMLElement, controllerOptions: AddWordControllerOptions): () => void {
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
const rawBookType = Number(params.get('book_type'));
const bookType = Number.isFinite(rawBookType) ? rawBookType : 0;
const COLLECTION_BUSINESS_ID = 6;
const refs = {
  back: document.querySelector('#addWordBack'),
  input: document.querySelector('#et_words_input'),
  count: document.querySelector('#tv_words_count'),
  saveWrap: document.querySelector('#ll_save'),
  save: document.querySelector('#btn_save'),
  progress: document.querySelector('#tc_progress'),
  progressText: document.querySelector('#tc_progress span'),
  toast: document.querySelector('#addWordToast'),
};
let busy = false;
let toastTimer = 0;

function showToast(message) {
  window.clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
}

function parseWords(value = refs.input.value) {
  const seen = new Set();
  return String(value)
    .split('\n')
    .map((word) => word.trim())
    .filter((word) => word && !seen.has(word) && seen.add(word));
}

function renderCount() {
  const count = parseWords().length;
  refs.count.textContent = `${count}/6000`;
  refs.count.classList.toggle('is-over', count > 6000);
  refs.save.disabled = busy || count === 0;
}

function setBusy(value, message = '\u6b63\u5728\u68c0\u67e5\u5355\u8bcd\u4e2d\uff0c\u8bf7\u7a0d\u7b49...') {
  busy = Boolean(value);
  refs.progressText.textContent = message;
  refs.progress.hidden = !busy;
  refs.saveWrap.hidden = busy;
  renderCount();
}

function readSessionJson(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function goBack() {
  if (history.length > 1) history.back();
  else location.href = './notebook.html#today';
}

function delay(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function finishSuccess() {
  showToast('\u6dfb\u52a0\u6210\u529f');
  window.setTimeout(() => { location.href = './notebook.html#today'; }, 450);
}

async function pollUpload(taskId) {
  let lastStatus = null;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const status = await ShanbayApi.get('/wordscollection/words_bulk_upload', {
      task_id: taskId,
      business_id: COLLECTION_BUSINESS_ID,
      book_type: bookType,
    });
    const value = status?.status;
    lastStatus = value === undefined || value === null ? null : Number(value);
    if (lastStatus !== 1 && lastStatus !== 2) {
      if (lastStatus === null) throw new Error(status?.errorMsg || status?.error_msg || '\u7f51\u7edc\u5f02\u5e38');
      finishSuccess();
      return;
    }
    if (attempt < 9) await delay(1000);
  }
  throw new Error('\u66f4\u65b0\u8d85\u65f6\uff0c\u8bf7\u7a0d\u540e\u518d\u8bd5');
}

async function addWords(words) {
  if (!words.length) {
    finishSuccess();
    return;
  }
  const upload = await ShanbayApi.post(`/wordscollection/words_bulk_upload?book_type=${bookType}`, {
    businessId: COLLECTION_BUSINESS_ID,
    words,
  });
  const taskId = upload?.taskId || upload?.task_id || '';
  if (!taskId) {
    finishSuccess();
    return;
  }
  await pollUpload(taskId);
}

async function submitWords() {
  if (busy) return;
  const words = parseWords();
  if (!words.length) return;
  if (words.length > 6000) {
    void 0;
    return;
  }
  setBusy(true, '\u6b63\u5728\u68c0\u67e5\u5355\u8bcd\u4e2d\uff0c\u8bf7\u7a0d\u7b49...');
  try {
    const validation = await ShanbayApi.post('/abc/words/validate', { words });
    const result = Array.isArray(validation?.result) ? validation.result : null;
    if (!result) throw new Error('\u5355\u8bcd\u6821\u9a8c\u5931\u8d25');
    const validWords = result.filter((item) => item?.id).map((item) => String(item.word || '').trim()).filter(Boolean);
    const invalidWords = result.filter((item) => !item?.id).map((item) => String(item.word || '').trim()).filter(Boolean);
    if (invalidWords.length) {
      sessionStorage.setItem('shanbei:word-collection-correction', JSON.stringify({
        bookType,
        validWords,
        invalidWords,
        returnUrl: `./add-word.html?book_type=${bookType}`,
      }));
      location.href = './upload-result.html';
      return;
    }
    await addWords(validWords);
  } catch (error) {
    void 0;
  } finally {
    if (location.pathname.endsWith('/add-word.html')) setBusy(false);
  }
}

async function resumeCorrection() {
  const correction = readSessionJson('shanbei:word-collection-correction');
  const result = readSessionJson('shanbei:upload-result');
  if (!correction || !result || !String(correction.returnUrl || '').startsWith('./add-word.html')) return false;
  sessionStorage.removeItem('shanbei:upload-result');
  sessionStorage.removeItem('shanbei:word-collection-correction');
  if (result.mode === 'back') {
    const words = [...(correction.validWords || []), ...(result.original || [])].filter(Boolean);
    refs.input.value = [...new Set(words.map((word) => String(word).trim()).filter(Boolean))].join('\n');
    renderCount();
    return true;
  }
  const combined = [...(correction.validWords || []), ...(result.edited || [])]
    .map((word) => String(word).trim())
    .filter(Boolean);
  const words = [...new Set(combined)];
  setBusy(true, '\u6b63\u5728\u6dfb\u52a0\u5355\u8bcd\u4e2d\uff0c\u8bf7\u7a0d\u7b49...');
  try {
    await addWords(words);
  } catch (error) {
    void 0;
    setBusy(false);
  }
  return true;
}

refs.input.addEventListener('input', renderCount);
refs.back.addEventListener('click', goBack);
refs.save.addEventListener('click', submitWords);
(async () => {
  renderCount();
  await resumeCorrection();
})();
  return () => {
    environment.cleanup();
  };
}
