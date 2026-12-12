// Generated from the reverse-engineered book-tag.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface BookTagControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountBookTagController(root: HTMLElement, controllerOptions: BookTagControllerOptions): () => void {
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

const hotTags = document.querySelector('#hotTags');
const normalTags = document.querySelector('#normalTags');
const toast = document.querySelector('#tagToast');
const specialTagIds = new Set(['bbohes', 'zkvse', 'ksxwl']);
let toastTimer = 0;

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function openTag(tag) {
  if (specialTagIds.has(tag.id)) {
    location.href = `./recommend-question.html?tag_id=${encodeURIComponent(tag.id)}&tag_name=${encodeURIComponent(tag.name || '')}`;
    return;
  }
  location.href = `./book-store.html?tag=${encodeURIComponent(tag.id)}`;
}

function renderTags(tags) {
  hotTags.replaceChildren();
  normalTags.replaceChildren();
  tags.forEach((tag) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tag-chip';
    button.dataset.tagId = tag.id || '';
    button.dataset.tagType = String(tag.tag_type ?? '');
    button.dataset.androidId = 'com.shanbay.sentence:id/tv_tag';
    button.textContent = tag.name || '';
    button.addEventListener('click', () => openTag(tag));
    (Number(tag.tag_type) === 3 ? hotTags : normalTags).append(button);
  });
}

async function boot() {
  ShanbayApi.markSource('loading');
  try {
    const payload = await ShanbayApi.get('/wordsapp/tags');
    const tags = (payload?.objects || []).filter((tag) => [3, 4].includes(Number(tag.tag_type)));
    renderTags(tags);
    document.documentElement.dataset.hotTagCount = String(tags.filter((tag) => Number(tag.tag_type) === 3).length);
    document.documentElement.dataset.normalTagCount = String(tags.filter((tag) => Number(tag.tag_type) === 4).length);
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.message });
    void 0;
  }
}

document.querySelector('#tagBack').addEventListener('click', () => {
  if (history.length > 1) history.back();
  else location.href = './learning-profile.html?from=profile';
});
boot();

  return () => {
    environment.cleanup();
  };
}
