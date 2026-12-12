const VERSION = 'shanbei-spa-v30';
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const MEDIA_CACHE = `${VERSION}-media`;
const API_CACHE = `${VERSION}-api`;
const CORE_ASSETS = [
  '/vendor/lottie.min.js',
];
const CORE_MEDIA = [
  '/apk-resources/assets/fonts/NotoSans-Regular.otf',
  '/apk-resources/assets/fonts/NotoSans-Bold.otf',
  '/apk-resources/res/font/misans_bold.ttf',
  '/apk-resources/res/font/inter_bold.ttf',
  '/apk-resources/res/font/inter_semibold.ttf',
  '/apk-resources/res/font/opposans_b.ttf',
  '/apk-resources/res/font/bebasneue_bold.ttf',
  '/apk-resources/res/font/bebas_neue_bold.otf',
  '/apk-resources/native-fonts/SourceHanSerifCN-Regular.otf',
  '/apk-resources/native-fonts/SourceHanSerifCN-Bold.otf',
  '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_bg_2.webp',
  '/apk-resources/assets/anim/biz_words_icon_check_days_continuous_fire.json',
  '/apk-resources/assets/anim/biz_words_icon_check_days_uncontinuous_fire.json',
];
const MEDIA_PREFIXES = [
  '/apk-resources/',
  '/local-data/',
  '/local-media/',
  '/webview-assets/',
  '/audio-cache/',
  '/phrase-assets/',
  '/word-table-assets/',
  '/vocab-quiz-assets/',
  '/home-assets/',
  '/about-assets/',
  '/message-assets/',
  '/account-assets/',
  '/login-assets/',
];

function shellAssetUrls(html) {
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(match[1], self.location.origin);
    if (url.origin !== self.location.origin) continue;
    if (url.pathname.startsWith('/spa/assets/')) urls.add(`${url.pathname}${url.search}`);
  }
  return [...urls];
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const response = await fetch('/spa/', { cache: 'reload' });
    if (!response.ok) throw new Error(`SPA shell install failed: ${response.status}`);
    const shell = await caches.open(SHELL_CACHE);
    await shell.put('/spa/', response.clone());
    const html = await response.text();
    const assets = await caches.open(ASSET_CACHE);
    const media = await caches.open(MEDIA_CACHE);
    const cacheUrls = async (cache, urls) => Promise.all(urls.map(async (url) => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const asset = await fetch(url, { cache: 'reload' });
          if (asset.status === 200) {
            await cache.put(url, asset);
            return;
          }
        } catch {}
      }
    }));
    await Promise.all([
      cacheUrls(assets, shellAssetUrls(html)),
      cacheUrls(assets, CORE_ASSETS),
      cacheUrls(media, CORE_MEDIA),
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request).then(async (response) => {
    if (response.status === 200) {
      await cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  }).catch(() => null);
  return cached || network || Response.error();
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.status === 200) {
      const cache = await caches.open(SHELL_CACHE);
      await cache.put('/spa/', response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    const cache = await caches.open(SHELL_CACHE);
    return (await cache.match('/spa/')) || Response.error();
  }
}

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    if (response.status === 200) {
      await cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    return (await cache.match(request)) || Response.error();
  }
}

async function clearApiCache() {
  await caches.delete(API_CACHE);
}

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_SESSION') return;
  event.waitUntil((async () => {
    const request = new Request('/host-session', { credentials: 'include', cache: 'no-store' });
    const response = await fetch(request);
    if (response.status !== 200) return;
    const cache = await caches.open(API_CACHE);
    await cache.put(request, response.clone());
  })().catch(() => undefined));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method !== 'GET') {
    if ((url.pathname === '/host-login' && request.method === 'POST') || (url.pathname === '/host-logout' && request.method === 'POST')) {
      event.respondWith((async () => {
        const response = await fetch(request);
        if (response.ok) await clearApiCache();
        return response;
      })());
    }
    return;
  }
  if (request.headers.has('range')) return;
  if (url.pathname === '/host-session' || url.pathname.startsWith('/shanbay-api/') || url.pathname.startsWith('/sse-api/')) {
    event.respondWith(networkFirstApi(request));
    return;
  }
  if (request.mode === 'navigate' && url.pathname.startsWith('/spa')) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname.startsWith('/spa/assets/')) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
    return;
  }
  if (MEDIA_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(staleWhileRevalidate(request, MEDIA_CACHE));
    return;
  }
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.json') || url.pathname.endsWith('.woff') || url.pathname.endsWith('.woff2') || url.pathname.endsWith('.ttf') || url.pathname.endsWith('.otf')) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
  }
});





