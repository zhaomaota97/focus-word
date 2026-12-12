(function attachYoungState(global) {
  'use strict';
  const SHOW_ENTER_DIALOG_KEY = 'show_enter_dialog';
  let resolvedUserId = '';
  const ready = fetch('/shanbay-api/bayuser/user_detail', { cache: 'no-store' })
    .then((response) => response.ok ? response.json() : null)
    .then((user) => {
      resolvedUserId = String(user?.id || user?.user_id || 'anonymous');
      return resolvedUserId;
    })
    .catch(() => {
      resolvedUserId = 'anonymous';
      return resolvedUserId;
    });

  function userId() {
    return resolvedUserId || 'anonymous';
  }

  function enabledKey() {
    return `TEENAGER_STATE_ENABLE_${userId()}`;
  }

  function passwordKey() {
    return `KEY_TEENAGER_PW${userId()}`;
  }

  function enabled() {
    try { return localStorage.getItem(enabledKey()) === 'true'; } catch { return false; }
  }

  function setEnabled(value) {
    try { localStorage.setItem(enabledKey(), value ? 'true' : 'false'); } catch {}
  }

  function passwordMatches(value) {
    try {
      const encoded = localStorage.getItem(passwordKey());
      return Boolean(encoded) && atob(encoded) === String(value);
    } catch {
      return false;
    }
  }

  function setPassword(value) {
    try { localStorage.setItem(passwordKey(), btoa(String(value))); } catch {}
  }

  function showEnterDialog() {
    try { return localStorage.getItem(SHOW_ENTER_DIALOG_KEY) !== 'false'; } catch { return true; }
  }

  function dismissEnterDialog() {
    try { localStorage.setItem(SHOW_ENTER_DIALOG_KEY, 'false'); } catch {}
  }

  function exemptTimeLimitForToday() {
    const now = new Date();
    const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    try { localStorage.setItem(`teen_time_exempted_${date}`, 'true'); } catch {}
  }

  global.YoungState = Object.freeze({
    ready,
    userId,
    enabled,
    setEnabled,
    passwordMatches,
    setPassword,
    showEnterDialog,
    dismissEnterDialog,
    exemptTimeLimitForToday,
  });
})(globalThis);