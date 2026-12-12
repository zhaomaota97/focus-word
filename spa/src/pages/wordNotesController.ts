// Generated from the reverse-engineered word-notes.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WordNotesControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWordNotesController(root: HTMLElement, controllerOptions: WordNotesControllerOptions): () => void {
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

const noteList = document.querySelector('#noteList');
const emptyView = document.querySelector('#emptyView');
const emptyText = document.querySelector('#emptyView p');
const typeButton = document.querySelector('#noteTypeButton');
const typeButtonLabel = document.querySelector('#noteTypeButtonLabel');
const typeOverlay = document.querySelector('#typeOverlay');
const typeOptions = document.querySelector('#typeOptions');
const typeOverlayTitle = typeOverlay.querySelector('.notes-type-popover__title');
const bookButton = document.querySelector('#bookFilterButton');
const bookOverlay = document.querySelector('#bookOverlay');
const bookOptions = document.querySelector('#bookOptions');
const toast = document.querySelector('#notesToast');
const noteActionMenu = document.querySelector('#noteActionMenu');
const noteActionEdit = document.querySelector('#noteActionEdit');
const noteActionRemove = document.querySelector('#noteActionRemove');
let toastTimer = 0;
let groups = [];
let currentFilter = 'all';
let activeNoteId = '';
let activeEditUrl = '';
let activeBookId = '';
let books = [];
let bookLoadPromise = null;

const filters = {
  all: { label: '全部', empty: '你还没有单词笔记哦', notes: () => allNotes() },
  created: { label: '我创建的', empty: '你还没有创建单词笔记哦', notes: () => allNotes().filter((note) => Number(note.type) === 3) },
  favorite: { label: '我收藏的', empty: '你还没有收藏单词笔记哦', notes: () => allNotes().filter((note) => Number(note.type) === 4) },
};

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function closeNoteActionMenu() {
  noteActionMenu.hidden = true;
  activeNoteId = '';
  activeEditUrl = '';
}

function openNoteActionMenu(anchor, note) {
  activeNoteId = note.id || '';
  activeEditUrl = `https://web.shanbay.com/words/app/user-notes/${encodeURIComponent(activeNoteId)}/edit`;
  noteActionMenu.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const left = Math.max(8, rect.left - rect.width - 44);
  const top = Math.max(8, Math.min(rect.top, window.innerHeight - noteActionMenu.offsetHeight - 8));
  noteActionMenu.style.left = `${left}px`;
  noteActionMenu.style.top = `${top}px`;
}

async function unfavoriteNote(note) {
  if (!note.id) return;
  const isOfficial = [1, 2].includes(Number(note.type)) || Boolean(note.official_ext?.label);
  try {
    await ShanbayApi.request(`/wordsapp/user_vocab_notes/${encodeURIComponent(note.id)}?is_official=${isOfficial}`, { method: 'DELETE' });
    groups = groups
      .map((group) => ({ ...group, notes: (group.notes || []).filter((item) => item.id !== note.id) }))
      .filter((group) => group.notes.length);
    updateFilterLabels();
    render();
    showToast('\u53d6\u6d88\u6536\u85cf');
  } catch (error) {
    void 0;
  }
}

async function removeCreatedNote(noteId) {
  if (!noteId) return;
  try {
    await ShanbayApi.request(`/wordsapp/user_vocab_notes/${encodeURIComponent(noteId)}`, { method: 'DELETE' });
    groups = groups
      .map((group) => ({ ...group, notes: (group.notes || []).filter((note) => note.id !== noteId) }))
      .filter((group) => group.notes.length);
    updateFilterLabels();
    render();
    showToast('\u5df2\u6210\u529f\u79fb\u9664');
  } catch (error) {
    void 0;
  }
}

function allNotes() {
  return groups.flatMap((group) => group.notes || []);
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function mediaUrls(note) {
  return (note.media_v2?.images || []).map((image) => image?.url).filter(Boolean);
}

function noteBadge(note) {
  const type = Number(note.type);
  if (type === 3) return { className: 'note-badge--created', label: '我创建的' };
  if (type === 4) return { className: 'note-badge--favorite', label: '我收藏的' };
  return { className: 'note-badge--official', label: '扇贝官方' };
}

function renderNote(note) {
  const item = el('article', 'note-item');
  item.dataset.noteId = note.id || '';
  const head = el('div', 'note-item__head');
  const badge = noteBadge(note);
  head.append(el('span', `note-badge ${badge.className}`, badge.label));
  if (note.official_ext?.label) head.append(el('span', 'note-tag', note.official_ext.label));
  if (Number(note.type) === 3 && note.id) {
    const edit = el('button', 'note-edit');
    edit.type = 'button';
    edit.dataset.editUrl = `https://web.shanbay.com/words/app/user-notes/${encodeURIComponent(note.id)}/edit`;
    edit.setAttribute('aria-label', '\u7f16\u8f91\u7b14\u8bb0');
    edit.setAttribute('aria-haspopup', 'menu');
    edit.dataset.androidId = 'com.shanbay.sentence:id/iv_edit';
    const image = el('img');
    image.src = '/apk-resources/res/drawable-xxhdpi/biz_words_my_create_note_edit_icon.webp';
    image.alt = '';
    edit.append(image);
    edit.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!noteActionMenu.hidden && activeNoteId === note.id) closeNoteActionMenu();
      else openNoteActionMenu(edit, note);
    });
    head.append(edit);
  } else if (Number(note.type) === 4) {
    const star = el('button', 'note-star');
    star.type = 'button';
    star.setAttribute('aria-label', '\u53d6\u6d88\u6536\u85cf');
    star.dataset.androidId = 'com.shanbay.sentence:id/iv_star';
    const image = el('img');
    image.src = '/apk-resources/res/drawable-xxhdpi/biz_words_my_create_note_favorite_icon.webp';
    image.alt = '';
    star.append(image);
    star.addEventListener('click', (event) => {
      event.stopPropagation();
      unfavoriteNote(note);
    });
    head.append(star);
  }
  item.append(head);
  item.append(el('p', 'note-content', note.content || ''));
  const urls = mediaUrls(note);
  if (urls.length) {
    const media = el('div', 'note-media');
    urls.forEach((url) => {
      const image = el('img');
      image.src = url;
      image.alt = '';
      media.append(image);
    });
    item.append(media);
  }
  if (Number(note.user_ext?.tag?.key || 0) === 2) {
    const examine = el('span', 'note-examine');
    const icon = el('img');
    icon.src = '/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_examine.webp';
    icon.alt = '';
    examine.append(icon, el('span', '', '\u5ba1\u6838\u4e2d'));
    item.append(examine);
  }
  if (note.user_ext?.remark) item.append(el('span', 'note-remark', note.user_ext.remark));
  const meta = el('div', 'note-meta');
  const nickname = note.user_ext?.user_info?.nickname;
  if (nickname) meta.append(el('span', '', nickname));
  const tagValue = note.user_ext?.tag?.value;
  if (tagValue) meta.append(el('span', '', tagValue));
  if (meta.childNodes.length) item.append(meta);
  return item;
}

function render() {
  closeNoteActionMenu();
  const selected = filters[currentFilter];
  const visibleNotes = selected.notes();
  const visibleIds = new Set(visibleNotes.map((note) => note.id));
  const visibleGroups = groups
    .map((group) => ({ ...group, notes: (group.notes || []).filter((note) => visibleIds.has(note.id)) }))
    .filter((group) => group.notes.length);
  noteList.replaceChildren();
  emptyView.hidden = visibleGroups.length !== 0;
  emptyText.textContent = selected.empty;
  if (!visibleGroups.length) return;
  visibleGroups.forEach((group) => {
    const article = el('article', 'notes-group');
    article.dataset.noteWord = group.word || '';
    const header = el('h2', 'notes-group__word');
    const link = el('a', '', group.word || '');
    link.href = `./search.html?q=${encodeURIComponent(group.word || '')}`;
    header.append(link);
    article.append(header);
    group.notes.forEach((note) => article.append(renderNote(note)));
    article.dataset.androidId = 'com.shanbay.sentence:id/rv_my_notes';
    noteList.append(article);
  });
}

function updateFilterLabels() {
  Object.entries(filters).forEach(([key, filter]) => {
    filter.labelText = `${filter.label}${filter.notes().length}条`;
  });
  typeButtonLabel.textContent = filters[currentFilter].labelText;
  typeOverlayTitle.textContent = filters[currentFilter].labelText;
  typeOptions.replaceChildren(...Object.entries(filters).map(([key, filter]) => {
    const option = el('button', 'notes-type-option', filter.labelText);
    option.type = 'button';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(key === currentFilter));
    option.addEventListener('click', () => {
      currentFilter = key;
      typeOverlay.hidden = true;
      typeButton.setAttribute('aria-expanded', 'false');
      updateFilterLabels();
      render();
    });
    return option;
  }));
}

async function loadGroups(bookId = '') {
  ShanbayApi.markSource('loading');
  const params = { ipp: 20, page: 1, ...(bookId ? { book_id: bookId } : {}) };
  const first = await ShanbayApi.get('/wordsapp/user_vocab_notes/v2/agg', params);
  const total = Number(first?.total || first?.objects?.length || 0);
  const pages = Math.max(1, Math.ceil(total / 20));
  const all = [...(first?.objects || [])];
  for (let page = 2; page <= pages; page += 1) {
    const payload = await ShanbayApi.get('/wordsapp/user_vocab_notes/v2/agg', { ...params, page });
    all.push(...(payload?.objects || []));
  }
  groups = all;
  ShanbayApi.markSource('api');
  updateFilterLabels();
  render();
}

async function fetchBooks() {
  if (books.length) return books;
  if (bookLoadPromise) return bookLoadPromise;
  bookLoadPromise = ShanbayApi.get('/wordsapp/user_material_books').then((payload) => {
    books = (payload?.objects || [])
      .map((item) => item?.materialbook || item)
      .filter((book) => book?.id)
      .map((book) => ({ id: String(book.id), name: String(book.name || '') }));
    return books;
  }).finally(() => { bookLoadPromise = null; });
  return bookLoadPromise;
}

function renderBookOptions() {
  const options = [{ id: '', name: '全部' }, ...books];
  bookOptions.replaceChildren(...options.map((book) => {
    const option = el('button', 'notes-type-option', book.name);
    option.type = 'button';
    option.dataset.bookId = book.id;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(book.id === activeBookId));
    option.addEventListener('click', async () => {
      activeBookId = book.id;
      bookButton.querySelector('span').textContent = book.name;
      bookOverlay.hidden = true;
      await loadGroups(activeBookId);
    });
    return option;
  }));
}

async function loadBooks() {
  try {
    await fetchBooks();
    renderBookOptions();
    bookOverlay.hidden = false;
  } catch {
    void 0;
  }
}

typeButton.addEventListener('click', () => {
  const opening = typeOverlay.hidden;
  typeOverlay.hidden = !opening;
  typeButton.setAttribute('aria-expanded', String(opening));
});
document.querySelector('#typeBackdrop').addEventListener('click', () => {
  typeOverlay.hidden = true;
  typeButton.setAttribute('aria-expanded', 'false');
});
bookButton.addEventListener('click', loadBooks);
document.querySelector('#bookBackdrop').addEventListener('click', () => { bookOverlay.hidden = true; });
noteActionEdit.addEventListener('click', (event) => {
  event.stopPropagation();
  const url = activeEditUrl;
  closeNoteActionMenu();
  if (url) window.open(url, '_blank', 'noopener');
});
noteActionRemove.addEventListener('click', async (event) => {
  event.stopPropagation();
  const noteId = activeNoteId;
  closeNoteActionMenu();
  await removeCreatedNote(noteId);
});
document.addEventListener('click', (event) => {
  if (!noteActionMenu.hidden && !event.target.closest('#noteActionMenu') && !event.target.closest('.note-edit')) {
    closeNoteActionMenu();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeNoteActionMenu();
});

Promise.all([loadGroups(), fetchBooks()]).catch((error) => {
  ShanbayApi.markSource('unavailable', { reason: error.message });
  noteList.replaceChildren(el('div', 'notes-error', `单词笔记加载失败：${error.message}`));
  emptyView.hidden = true;
});

  return () => {
    environment.cleanup();
  };
}
