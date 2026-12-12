import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';

export interface LegacyNavigationOptions {
  navigateInternal: (path: string) => void;
  navigateLegacy: (path: string) => void;
  search?: string;
}

export interface LegacyHistory {
  readonly state: unknown;
  readonly length: number;
  pushState: (state: unknown, title: string, url?: string | URL | null) => void;
  replaceState: (state: unknown, title: string, url?: string | URL | null) => void;
  back: () => void;
  forward: () => void;
  go: (delta?: number) => void;
}

export interface LegacyEnvironment {
  document: LegacyScopedDocument;
  window: Window;
  location: LegacyLocation;
  history: LegacyHistory;
  cleanup: () => void;
}

export interface LegacyLocation {
  readonly search: string;
  readonly pathname: string;
  readonly hash: string;
  readonly origin: string;
  href: string;
  assign: (path: string) => void;
  replace: (path: string) => void;
}

export interface LegacyScopedDocument {
  querySelector: HTMLElement['querySelector'];
  querySelectorAll: HTMLElement['querySelectorAll'];
  createElement: Document['createElement'];
  createTextNode: Document['createTextNode'];
  createDocumentFragment: Document['createDocumentFragment'];
  body: HTMLElement;
  documentElement: HTMLElement;
  execCommand: Document['execCommand'];
  addEventListener: Document['addEventListener'];
  removeEventListener: Document['removeEventListener'];
}

export function createLegacyEnvironment(root: HTMLElement, options: LegacyNavigationOptions): LegacyEnvironment {
  const listeners: Array<{ type: string; listener: EventListenerOrEventListenerObject; options?: boolean | AddEventListenerOptions }> = [];
  const windowListeners: Array<{ type: string; listener: EventListenerOrEventListenerObject; options?: boolean | AddEventListenerOptions }> = [];
  const nativeDocument = globalThis.document;

  const scopedDocument: LegacyScopedDocument = {
    querySelector: root.querySelector.bind(root) as HTMLElement['querySelector'],
    querySelectorAll: root.querySelectorAll.bind(root) as HTMLElement['querySelectorAll'],
    createElement: nativeDocument.createElement.bind(nativeDocument),
    createTextNode: nativeDocument.createTextNode.bind(nativeDocument),
    createDocumentFragment: nativeDocument.createDocumentFragment.bind(nativeDocument),
    body: nativeDocument.body,
    documentElement: nativeDocument.documentElement,
    execCommand: nativeDocument.execCommand.bind(nativeDocument),
    addEventListener(type: string, listener: EventListenerOrEventListenerObject, listenerOptions?: boolean | AddEventListenerOptions) {
      nativeDocument.addEventListener(type, listener, listenerOptions);
      listeners.push({ type, listener, options: listenerOptions });
    },
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject, listenerOptions?: boolean | EventListenerOptions) {
      nativeDocument.removeEventListener(type, listener, listenerOptions);
      const index = listeners.findIndex((item) => item.type === type && item.listener === listener);
      if (index >= 0) listeners.splice(index, 1);
    },
  };

  const location: LegacyLocation = {
    get search() { return options.search ?? globalThis.location.search; },
    get pathname() { return globalThis.location.pathname; },
    get hash() { return globalThis.location.hash; },
    get origin() { return globalThis.location.origin; },
    get href() { return globalThis.location.href; },
    set href(value: string) { options.navigateLegacy(value); },
    assign(path) { options.navigateLegacy(path); },
    replace(path) { options.navigateLegacy(path); },
  };

  const legacyHistory: LegacyHistory = {
    get state() { return globalThis.history.state; },
    get length() { return globalThis.history.length; },
    pushState(state, title, url) {
      if (url && String(url).split(/[?#]/, 1)[0]?.endsWith('.html')) {
        options.navigateLegacy(String(url));
        return;
      }
      globalThis.history.pushState(state, title, url);
    },
    replaceState(state, title, url) {
      if (url && String(url).split(/[?#]/, 1)[0]?.endsWith('.html')) {
        options.navigateLegacy(String(url));
        return;
      }
      globalThis.history.replaceState(state, title, url);
    },
    back() { globalThis.history.back(); },
    forward() { globalThis.history.forward(); },
    go(delta = 0) { globalThis.history.go(delta); },
  };

  const window = new Proxy(globalThis.window, {
    get(target, property) {
      if (property === 'location') return location;
      if (property === 'addEventListener') {
        return (type: string, listener: EventListenerOrEventListenerObject, listenerOptions?: boolean | AddEventListenerOptions) => {
          target.addEventListener(type, listener, listenerOptions);
          windowListeners.push({ type, listener, options: listenerOptions });
        };
      }
      if (property === 'removeEventListener') {
        return (type: string, listener: EventListenerOrEventListenerObject, listenerOptions?: boolean | EventListenerOptions) => {
          target.removeEventListener(type, listener, listenerOptions);
          const index = windowListeners.findIndex((item) => item.type === type && item.listener === listener);
          if (index >= 0) windowListeners.splice(index, 1);
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
    set(target, property, value) {
      if (property === 'location') return true;
      return Reflect.set(target, property, value, target);
    },
  });

  const onAnchorClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    const anchor = target?.closest<HTMLAnchorElement>('a[href]');
    if (!anchor || anchor.target || anchor.hasAttribute('download') || event.defaultPrevented) return;
    event.preventDefault();
    options.navigateLegacy(anchor.getAttribute('href') || '');
  };
  root.addEventListener('click', onAnchorClick);

  return {
    document: scopedDocument,
    window,
    location,
    history: legacyHistory,
    cleanup() {
      root.removeEventListener('click', onAnchorClick);
      for (const item of listeners) nativeDocument.removeEventListener(item.type, item.listener, item.options);
      for (const item of windowListeners) globalThis.window.removeEventListener(item.type, item.listener, item.options);
      listeners.length = 0;
      windowListeners.length = 0;
    },
  };
}

export interface LegacyShanbayApiOptions {
  queryClient: QueryClient;
  onSource: (source: string, detail?: Record<string, unknown>) => void;
}

export function legacyApiTarget(path: string, params: Record<string, unknown> = {}): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.set(key, String(value));
  });
  return `${path}${search.size ? `?${search}` : ''}`;
}


export function legacyApiQueryOptions<T>(target: string) {
  return queryOptions({
    queryKey: ['legacy-shanbay-api', target] as const,
    queryFn: () => apiRequest<T>(`/shanbay-api${target}`),
    staleTime: 15_000,
    gcTime: 10 * 60_000,
  });
}

export function createLegacyShanbayApi({ queryClient, onSource }: LegacyShanbayApiOptions) {
  const request = <T>(path: string, init: RequestInit = {}) => apiRequest<T>(`/shanbay-api${path}`, init);
  const get = <T>(path: string, params: Record<string, unknown> = {}) => {
    const target = legacyApiTarget(path, params);
    return queryClient.fetchQuery(legacyApiQueryOptions<T>(target));
  };
  const send = <T>(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown) => request<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const getAll = async (path: string, params: Record<string, unknown> = {}, key = 'objects', pageParam = 'page', sizeParam = 'ipp') => {
    const size = Number(params[sizeParam] || 20);
    const first: any = await get(path, { ...params, [pageParam]: 1, [sizeParam]: size });
    const total = Number(first?.total || 0);
    const rows = [...(first?.[key] || [])];
    if (!total || rows.length >= total) return { ...first, [key]: rows };
    const pageCount = Math.ceil(total / size);
    let nextPage = 2;
    while (nextPage <= pageCount) {
      const batch: number[] = [];
      for (let page = nextPage; page < nextPage + 4 && page <= pageCount; page += 1) batch.push(page);
      const pages = await Promise.all(batch.map((page) => get<any>(path, { ...params, [pageParam]: page, [sizeParam]: size })));
      pages.forEach((payload) => rows.push(...(payload?.[key] || [])));
      nextPage += batch.length;
      if (pages.every((payload) => !(payload?.[key] || []).length)) break;
    }
    return { ...first, [key]: rows, total: total || rows.length };
  };
  const toWord = (entry: any, index = 0) => {
    const vocabulary = entry?.vocabulary || entry || {};
    const record = Array.isArray(entry?.objects) ? (entry.objects[0] || {}) : (entry?.objects || {});
    const senses = vocabulary.senses || [];
    const sense = senses[0] || {};
    const sound = vocabulary.sound || sense.sound || {};
    const audioUrl = (sound.audio_us_urls || [])[0] || (sound.audio_uk_urls || [])[0] || sound.audio_def_cn_url || '';
    return {
      index,
      vocabularyId: vocabulary.vocabulary_id || vocabulary.id || entry?.vocabulary_id || '',
      word: vocabulary.word || vocabulary.content || entry?.word || '',
      ipaUk: sound.ipa_uk || '',
      ipaUs: sound.ipa_us || '',
      pos: sense.pos || '',
      definitionCn: sense.definition_cn || entry?.definition_cn || '',
      definitionEn: sense.definition_en || entry?.definition_en || '',
      audioUrl,
      audioPath: audioUrl,
      reviewLabel: record.source_name || '',
      createdAt: record.created_at || '',
      appName: record.app_name || '',
      sourceName: record.source_name || '',
      businessId: record.business_id,
      senses,
      sound,
    };
  };
  const loadWordCollection = async (params: Record<string, unknown> = {}) => {
    const payload: any = await getAll('/wordscollection/words', { ipp: 20, ...params });
    return {
      total: Number(payload.total || payload.objects?.length || 0),
      words: (payload.objects || []).map((entry: any, index: number) => toWord(entry, index)),
    };
  };
  const loadVocabSenses = async (ids: string[], dictId: string) => {
    const unique = [...new Set((ids || []).filter(Boolean))];
    const objects: any[] = [];
    for (let offset = 0; offset < unique.length; offset += 10) {
      const chunk = unique.slice(offset, offset + 10);
      const payload: any = await get('/wordsapp/vocab/vocab_senses', {
        dict_id: dictId,
        vocab_ids: chunk.join(','),
        use_cdn: 'redirect',
      });
      objects.push(...(payload?.objects || []));
    }
    return new Map(objects.map((item) => [item.vocabulary_id || item.id, item]));
  };
  return {
    request,
    get,
    post: <T>(path: string, body?: unknown) => send<T>('POST', path, body),
    put: <T>(path: string, body?: unknown) => send<T>('PUT', path, body),
    delete: <T>(path: string) => send<T>('DELETE', path),
    getAll,
    loadWordCollection,
    loadVocabSenses,
    toWord,
    markSource: onSource,
  };
}
