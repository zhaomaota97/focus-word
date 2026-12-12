(() => {
  const API_PREFIX = '/shanbay-api';
  const TOAST_IMAGE = './account-assets/8b497b8d3921396768381673a6227054.ff48194bd31b22d0e71cddfbed2c510c.png';
  const NATIVE_ROUTES = {
    '/settings/profiles': 'account-settings.html',
    '/settings/phone-bind': 'phone-bind.html',
    '/settings/phone-verify': 'phone-verify.html',
    '/settings/phone-verify-v2': 'phone-verify-v2.html',
    '/settings/phone-confirm': 'phone-confirm.html',
    '/settings/phone-change': 'phone-change.html',
    '/settings/username-set': 'username-set.html',
    '/settings/password-set': 'password-set.html',
    '/settings/social-bind': 'social-bind.html',
    '/settings/social-unbind': 'social-unbind.html',
    '/settings/social-unbind-error': 'social-unbind-error.html',
    '/settings/destroy/confirm': 'account-destroy-confirm.html',
    '/settings/destroy/tips': 'account-destroy-tips.html',
    '/settings/destroy/web': 'account-destroy-web.html',
  };
  let toastTimer = 0;

  function ensureToastHost() {
    let host = document.querySelector('#bayaccount-toast-container');
    if (!host) {
      host = document.createElement('div');
      host.id = 'bayaccount-toast-container';
      host.className = 'account-toast-host';
      document.body.appendChild(host);
    }
    return host;
  }

  function showToast(content, options = {}) {
    const host = ensureToastHost();
    window.clearTimeout(toastTimer);
    host.textContent = '';
    const node = document.createElement('div');
    node.className = `account-toast${options.error ? ' is-error' : ''}${options.center ? ' is-center' : ''}`;
    if (options.error) {
      const icon = document.createElement('img');
      icon.src = TOAST_IMAGE;
      icon.alt = 'error';
      node.appendChild(icon);
    }
    node.appendChild(document.createTextNode(String(content || '')));
    host.appendChild(node);
    toastTimer = window.setTimeout(() => { host.textContent = ''; }, Number(options.duration || 2000));
  }

  function errorMessage(error, fallback) {
    return error?.payload?.msg || error?.payload?.message || error?.message || fallback;
  }

  async function api(path, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    const url = new URL(`${API_PREFIX}${path}`, location.href);
    Object.entries(options.params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    });
    const init = { method, cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json', ...(options.headers || {}) } };
    if (options.body !== undefined && method !== 'GET' && method !== 'HEAD') {
      init.headers['Content-Type'] = 'application/json; charset=UTF-8';
      init.body = JSON.stringify(options.body);
    }
    const response = await fetch(url, init);
    const text = await response.text();
    let payload = null;
    if (text) {
      try { payload = JSON.parse(text); } catch { payload = text; }
    }
    if (!response.ok) {
      const error = new Error(payload?.msg || payload?.message || `HTTP ${response.status}`);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }
    return payload;
  }

  function getUserDetail() {
    return api('/bayuser/user_detail');
  }

  function digits(value) {
    return String(value || '').replace(/\D+/g, '');
  }

  function maskPhone(value) {
    const phone = String(value || '');
    return /^\d{11}$/.test(phone) ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : phone || '未绑定';
  }

  function pageForPath(path) {
    return NATIVE_ROUTES[path] || null;
  }

  function navigate(path, params = {}, options = {}) {
    const [rawPath, rawQuery = ''] = String(path).split('?');
    const localPage = pageForPath(rawPath);
    if (!localPage) return false;
    const url = new URL(localPage, location.href);
    const query = new URLSearchParams(rawQuery);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    });
    url.search = query.toString();
    if (options.replace) location.replace(url);
    else location.href = url;
    return true;
  }

  function queryParam(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function nextDestination(fallback) {
    const next = queryParam('next');
    if (next) return next;
    return fallback;
  }

  function goNext(fallback) {
    const next = nextDestination(fallback);
    if (/^https?:\/\//.test(next)) {
      location.href = next;
      return;
    }
    const localPage = pageForPath(next.split('?')[0]);
    if (localPage) {
      location.href = next.replace(next.split('?')[0], localPage);
      return;
    }
    location.href = pageForPath(fallback) || 'account-settings.html';
  }

  function setDataSource(source, detail = {}) {
    document.documentElement.dataset.shanbayDataSource = source;
    window.dispatchEvent(new CustomEvent('shanbay:data-source', { detail: { source, ...detail } }));
  }

  function providerName(target) {
    return { wechat: '微信', weibo: '微博', qq: 'QQ' }[target] || '该平台';
  }

  function providerIcon(target) {
    if (target === 'wechat') return './apk-resources/res/drawable-xxhdpi/biz_account_user_icon_bay_signup_wechat.png';
    if (target === 'qq') return './apk-resources/res/drawable-xxhdpi/biz_account_user_icon_bay_signup_qq.png';
    if (target === 'weibo') return './apk-resources/res/drawable-xxhdpi/biz_account_user_icon_bay_signup_weibo.png';
    return '';
  }

  window.AccountFlow = { api, getUserDetail, showToast, errorMessage, digits, maskPhone, navigate, queryParam, nextDestination, goNext, setDataSource, providerName, providerIcon };
})();
