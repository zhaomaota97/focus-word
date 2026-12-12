// Generated from the reverse-engineered notifications.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface NotificationsControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountNotificationsController(root: HTMLElement, controllerOptions: NotificationsControllerOptions): () => void {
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

const API = '/shanbay-api';
const refs = {
  back: document.querySelector('#messageBack'),
  title: document.querySelector('#messageTitle'),
  more: document.querySelector('#messageMore'),
  categories: document.querySelector('#categoryView'),
  categoryList: document.querySelector('#categoryList'),
  messages: document.querySelector('#messageView'),
  messageList: document.querySelector('#messageList'),
  detail: document.querySelector('#messageDetail'),
  detailTime: document.querySelector('#messageDetailTime'),
  detailTitle: document.querySelector('#messageDetailTitle'),
  detailImage: document.querySelector('#messageDetailImage'),
  detailBody: document.querySelector('#messageDetailBody'),
  actionMenu: document.querySelector('#messageActionMenu'),
  toast: document.querySelector('#messageToast'),
};
let columns = [];
let activeColumn = null;
let activeMessages = [];
let activeMessage = null;
let page = 1;
let total = 0;
let view = 'categories';
let toastTimer = 0;

function showToast(message) {
  clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add('is-visible');
  toastTimer = setTimeout(() => refs.toast.classList.remove('is-visible'), 1700);
}

async function getJSON(path) {
  const response = await fetch(`${API}${path}`, { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || `HTTP ${response.status}`);
  return data;
}

function textFromHTML(html) {
  if (!html) return '';
  const template = document.createElement('template');
  template.innerHTML = html;
  return (template.content.textContent || '').replace(/\s+/g, ' ').trim();
}

function safeHTML(html) {
  const template = document.createElement('template');
  template.innerHTML = html || '';
  template.content.querySelectorAll('script,style,iframe,object,embed').forEach((node) => node.remove());
  template.content.querySelectorAll('*').forEach((node) => {
    [...node.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();
      if (name.startsWith('on') || (name === 'href' && value.startsWith('javascript:'))) node.removeAttribute(attribute.name);
    });
  });
  return template.innerHTML;
}

function displayTime(value) {
  if (!value) return '';
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!match) return String(value);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const date = `${match[1]}-${match[2]}-${match[3]}`;
  if (date === today && match[4]) return `${match[4]}:${match[5]}`;
  if (match[1] === String(now.getFullYear())) return `${match[2]}-${match[3]}`;
  return date;
}

function localImage(url) {
  if (!url) return '';
  if (/^(?:\.?\/|data:|blob:)/.test(url)) return url;
  return `/cdn-proxy?url=${encodeURIComponent(url)}`;
}

function columnWithAssets(column) {
  if (column._localIcon) return column;
  return { ...column, _localIcon: localImage(column.column_icon_url) };
}

function messageWithAssets(message) {
  if (message._localImage !== undefined) return message;
  return { ...message, _localImage: localImage(message.image_url) };
}

function renderCategories() {
  refs.categoryList.innerHTML = columns.map((column) => {
    const item = columnWithAssets(column);
    return `<button class="message-category" type="button" data-column="${item.column_id}" data-android-id="com.shanbay.sentence:id/layout_category_content">
      <span class="category-icon" data-android-id="com.shanbay.sentence:id/iv_category_icon"><img src="${item._localIcon || ''}" alt=""></span>
      <span class="category-copy"><strong data-android-id="com.shanbay.sentence:id/tv_category_title">${item.column_title || ''}</strong><small data-android-id="com.shanbay.sentence:id/tv_category_summary">${textFromHTML(item.latest_msg_title || item.latest_msg_content_html)}</small></span>
      <span class="category-side"><time data-android-id="com.shanbay.sentence:id/tv_category_time">${displayTime(item.latest_msg_created_at)}</time><b data-android-id="com.shanbay.sentence:id/tv_unread_badge">${item.unread_msg_count > 99 ? '99+' : item.unread_msg_count || ''}</b></span>
    </button>`;
  }).join('');
  refs.categoryList.querySelectorAll('[data-column]').forEach((button) => {
    button.addEventListener('click', () => openColumn(button.dataset.column));
  });
}

function renderMessages(reset) {
  if (reset) refs.messageList.innerHTML = '';
  const grouped = new Map();
  activeMessages.forEach((message) => {
    const time = displayTime(message.message_created_at);
    if (!grouped.has(time)) grouped.set(time, []);
    grouped.get(time).push(message);
  });
  const html = [...grouped.entries()].map(([time, items]) => `<div class="day-label">${time}</div>${items.map((raw) => {
    const message = messageWithAssets(raw);
    return `<button class="message-card" type="button" data-message="${message.id}" data-android-id="com.shanbay.sentence:id/slide_cell">
      ${message._localImage ? `<img class="message-card__image" src="${message._localImage}" alt="">` : ''}
      <span class="message-card__copy"><h2 data-android-id="com.shanbay.sentence:id/tv_message_item_title">${message.title || ''}</h2><p data-android-id="com.shanbay.sentence:id/tv_message_item_summary">${textFromHTML(message.content_html)}</p></span>
      <span class="message-card__arrow"><img class="native-chevron-icon" src="/apk-resources/res/drawable-xxhdpi/biz_app_sdk_icon_arrow_right.png" alt=""></span>
    </button>`;
  }).join('')}`).join('');
  refs.messageList.insertAdjacentHTML('beforeend', html);
  refs.messageList.querySelectorAll('[data-message]').forEach((button) => {
    button.addEventListener('click', () => openMessage(button.dataset.message));
  });
}

function setHeader(title, backHandler) {
  refs.title.textContent = title;
  refs.back.onclick = backHandler;
}

function leaveMessageCenter() {
  try {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    if (referrer && referrer.origin === location.origin && referrer.pathname !== location.pathname) {
      location.href = referrer.href;
      return;
    }
  } catch {}
  location.href = './index.html';
}

function showCategories() {
  view = 'categories';
  activeColumn = null;
  activeMessage = null;
  refs.categories.hidden = false;
  refs.messages.hidden = true;
  refs.detail.hidden = true;
  refs.actionMenu.hidden = true;
  setHeader('\u6d88\u606f\u4e2d\u5fc3', leaveMessageCenter);
}

async function openColumn(columnId, pushHistory = true) {
  activeColumn = columns.find((column) => column.column_id === columnId) || { column_id: columnId, column_title: '\u6d88\u606f' };
  activeMessages = [];
  page = 1;
  total = 0;
  view = 'messages';
  refs.categories.hidden = true;
  refs.messages.hidden = false;
  refs.detail.hidden = true;
  refs.actionMenu.hidden = true;
  refs.title.textContent = activeColumn.column_title || '\u6d88\u606f';
  refs.back.onclick = () => {
    if (history.state?.view === 'messages' && history.state.columnId === columnId) history.back();
    else showCategories();
  };
  if (pushHistory) history.pushState({ view: 'messages', columnId }, '', `#${columnId}`);
  await loadMessages(true);
}

async function loadMessages(reset) {
  if (reset) {
    refs.messageList.innerHTML = '<div class="day-label">\u6b63\u5728\u8bfb\u53d6\u6d88\u606f\u2026</div>';
    page = 1;
    activeMessages = [];
  }
  try {
    const data = await getJSON(`/announce/notification/${activeColumn.column_id}/user_messages?page=${page}`);
    const objects = data.objects || [];
    total = Number(data.total || 0);
    activeMessages.push(...objects);
    renderMessages(reset);
    ShanbayApi.markSource('api');
  } catch (error) {
    if (reset) {
      activeMessages = [];
      total = 0;
      refs.messageList.innerHTML = `<div class="day-label">\u6d88\u606f\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</div>`;
    }
    ShanbayApi.markSource('unavailable', { reason: error.message });
    void 0;
  }
}

function openMessage(messageId) {
  activeMessage = activeMessages.find((message) => message.id === messageId);
  if (!activeMessage) return;
  view = 'detail';
  refs.messages.hidden = true;
  refs.detail.hidden = false;
  refs.title.textContent = activeColumn.column_title || '\u6d88\u606f';
  refs.back.onclick = () => {
    if (history.state?.view === 'detail') {
      history.back();
      return;
    }
    view = 'messages';
    refs.detail.hidden = true;
    refs.messages.hidden = false;
    refs.title.textContent = activeColumn.column_title || '\u6d88\u606f';
    refs.back.onclick = showCategories;
  };
  refs.detailTime.textContent = displayTime(activeMessage.message_created_at);
  refs.detailTitle.textContent = activeMessage.title || '';
  const image = localImage(activeMessage.image_url);
  refs.detailImage.hidden = !image;
  refs.detailImage.src = image || '';
  refs.detailBody.innerHTML = safeHTML(activeMessage.content_html);
  refs.detail.scrollTop = 0;
  history.pushState({ view: 'detail', columnId: activeColumn.column_id, messageId }, '', `#${activeColumn.column_id}/${messageId}`);
}

async function boot() {
  showCategories();
  ShanbayApi.markSource('loading');
  refs.categoryList.innerHTML = '<div class="day-label">\u6b63\u5728\u8bfb\u53d6\u6d88\u606f\u2026</div>';
  try {
    const live = await getJSON('/announce/notification/column_info');
    columns = (live.objects || []).map(columnWithAssets);
    ShanbayApi.markSource('api');
    renderCategories();
    if (!columns.length) refs.categoryList.innerHTML = '<div class="day-label">\u6682\u65e0\u6d88\u606f\u680f\u76ee</div>';
    const hash = location.hash.replace(/^#/, '');
    if (hash) {
      const [columnId, messageId] = hash.split('/');
      if (columns.some((column) => column.column_id === columnId)) {
        await openColumn(columnId, false);
        if (messageId) openMessage(messageId);
      }
    }
  } catch (error) {
    columns = [];
    ShanbayApi.markSource('unavailable', { reason: error.message });
    refs.categoryList.innerHTML = `<div class="day-label">\u6d88\u606f\u4e2d\u5fc3\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</div>`;
    void 0;
  }
}

refs.more.addEventListener('click', () => {
  refs.actionMenu.hidden = !refs.actionMenu.hidden;
});

document.addEventListener('click', (event) => {
  if (!refs.actionMenu.hidden && !refs.actionMenu.contains(event.target) && event.target !== refs.more) refs.actionMenu.hidden = true;
});

async function markAllRead() {
  const response = await fetch(`${API}/announce/notification/user_messages`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ status: 1 }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  columns = columns.map((column) => ({ ...column, unread_msg_count: 0 }));
  renderCategories();
  ShanbayApi.markSource('api');
}

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('click', () => {
    refs.actionMenu.hidden = true;
    if (button.dataset.action === 'read-all') {
      document.querySelector('#confirmReadAll').hidden = false;
      return;
    }
    window.location.href = './message-settings.html';
  });
});

document.querySelector('#cancelReadAll').addEventListener('click', () => {
  document.querySelector('#confirmReadAll').hidden = true;
});

document.querySelector('#confirmReadAllButton').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await markAllRead();
    document.querySelector('#confirmReadAll').hidden = true;
  } catch (error) {
    ShanbayApi.markSource('unavailable', { reason: error.message });
    void 0;
  } finally {
    button.disabled = false;
  }
});

window.addEventListener('popstate', () => {
  const hash = location.hash.replace(/^#/, '');
  if (!hash) showCategories();
  else {
    const [columnId, messageId] = hash.split('/');
    openColumn(columnId, false).then(() => { if (messageId) openMessage(messageId); });
  }
});

boot();

  return () => {
    environment.cleanup();
  };
}
