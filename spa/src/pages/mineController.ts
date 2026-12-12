// Generated from the reverse-engineered mine.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface MineControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountMineController(root: HTMLElement, controllerOptions: MineControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
  const history = environment.history;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbayDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });

﻿const toast = document.querySelector('#mineToast');
let timer = 0;

function showToast(message) {
  window.clearTimeout(timer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  timer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

async function api(path) {
  return ShanbayApi.get(`/${path}`);
}

function resetProfile() {
  document.querySelector('#mineUsername').textContent = '--';
  document.querySelector('#mineUserId').textContent = '\u6247\u8d1dID\uff1a--';
  document.querySelector('#mineBadgeCount').textContent = '--';
  document.querySelector('#mineCheckinDays').textContent = '--';
  document.querySelector('#mineContinuousDays').textContent = '--';
  document.querySelector('#mineAvatar').src = '/apk-resources/res/drawable-xxhdpi/biz_words_image_user_profile_identity_placeholder.webp';
}

async function loadProfile() {
  ShanbayApi.markSource('loading');
  resetProfile();
  try {

    const [user, checkin, continuous, awards] = await Promise.all([
      api('bayuser/user'),
      api('uc/checkin'),
      api('wordsutils/continuous_checkin'),
      api('badge/user_awards/count'),
    ]);
    document.querySelector('#mineUsername').textContent = user.nickname || user.username || '--';
    document.querySelector('#mineUserId').textContent = `\u6247\u8d1dID\uff1a${user.id || '--'}`;
    document.querySelector('#mineBadgeCount').textContent = awards.count ?? '--';
    document.querySelector('#mineCheckinDays').textContent = checkin.checkin_days_num ?? '--';
    document.querySelector('#mineContinuousDays').textContent = continuous.continuous_checkin_days ?? '--';
    if (user.avatar_url) document.querySelector('#mineAvatar').src = user.avatar_url;
    ShanbayApi.markSource('api');
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.message });
    void 0;
  }
}

document.querySelectorAll('[data-href]').forEach((element) => {
  element.addEventListener('click', () => { window.location.href = element.dataset.href; });
});

document.querySelectorAll('[data-host-capability]').forEach((element) => {
  element.addEventListener('click', () => {
    const capability = element.dataset.hostCapability;
    const hostBridge = window.ShanbayNativeHost || globalThis.ShanbayNativeHost;
    if (hostBridge?.requestCapability) {
      hostBridge.requestCapability(capability);
      return;
    }
    void 0;
  });
});


loadProfile();


  return () => {
    window.clearTimeout(timer);
    environment.cleanup();
  };
}
