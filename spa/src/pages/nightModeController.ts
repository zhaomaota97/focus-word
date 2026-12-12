// Port of NightModeSettingActivity.initView/N0/O0/P0/W0 and SysNightModeUtil/SBNightModeUtils.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface NightModeControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

const FOLLOW_SYSTEM_KEY = 'key_night_mode_follow_system';
const CURRENT_NIGHT_KEY = 'key_current_mode';
const EYES_MODE_KEY = 'key_eyes_mode';

function readBoolean(key: string, fallback = false) {
  const value = localStorage.getItem(key);
  return value === null ? fallback : value === 'true';
}

export function mountNightModeController(root: HTMLElement, controllerOptions: NightModeControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const follow = document.querySelector('#followSystemSwitch');
  const options = document.querySelector('#themeOptions');
  const buttons = [...document.querySelectorAll('.night-option')];

  const state = {
    followSystem: readBoolean(FOLLOW_SYSTEM_KEY),
    night: readBoolean(CURRENT_NIGHT_KEY),
    eyes: readBoolean(EYES_MODE_KEY),
  };

  const activeMode = () => state.eyes ? 'eye' : state.night ? 'night' : 'normal';
  const effectiveDark = () => state.followSystem ? media.matches : state.night && !state.eyes;

  function apply() {
    const mode = activeMode();
    document.documentElement.classList.toggle('dark', effectiveDark());
    document.documentElement.classList.toggle('eye-mode', state.eyes && !state.followSystem);
    document.documentElement.dataset.themeMode = mode;
    follow.setAttribute('aria-checked', String(state.followSystem));
    follow.classList.toggle('is-on', state.followSystem);
    options.classList.toggle('is-disabled', state.followSystem);
    options.hidden = state.followSystem;
    buttons.forEach((button) => {
      const selected = button.dataset.theme === mode;
      button.classList.toggle('is-selected', selected);
      button.querySelector('i')?.setAttribute('aria-checked', String(selected));
    });
  }

  function persist() {
    localStorage.setItem(FOLLOW_SYSTEM_KEY, String(state.followSystem));
    localStorage.setItem(CURRENT_NIGHT_KEY, String(state.night));
    localStorage.setItem(EYES_MODE_KEY, String(state.eyes));
    apply();
  }

  function setMode(mode: string) {
    state.followSystem = false;
    state.night = mode === 'night';
    state.eyes = mode === 'eye';
    persist();
  }

  follow.addEventListener('click', () => {
    state.followSystem = !state.followSystem;
    if (state.followSystem) {
      state.night = false;
      state.eyes = false;
    }
    persist();
  });

  buttons.forEach((button) => button.addEventListener('click', () => {
    if (!state.followSystem) setMode(button.dataset.theme || 'normal');
  }));

  const onSystemTheme = () => {
    if (state.followSystem) apply();
  };
  media.addEventListener?.('change', onSystemTheme);
  apply();

  return () => {
    media.removeEventListener?.('change', onSystemTheme);
    environment.cleanup();
  };
}
