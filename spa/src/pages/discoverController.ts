// Generated from the reverse-engineered discover.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface DiscoverControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountDiscoverController(root: HTMLElement, controllerOptions: DiscoverControllerOptions): () => void {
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

(() => {
  const refs = {
    quoteBox: document.querySelector('.quote-box'),
    quoteLink: document.querySelector('#quoteLink'),
    quoteImage: document.querySelector('#quoteImage'),
    quoteDate: document.querySelector('#quoteDate'),
    quoteContent: document.querySelector('#quoteContent'),
    entryChallenge: document.querySelector('#entryChallenge'),
    writeLab: document.querySelector('#writeLabEntry'),
    toast: document.querySelector('#discoverToast'),
  };
  const QUOTE_FALLBACK_URL = 'https://www.shanbay.com/soup/mobile/quote/today/?bay_is_oinwv=true';
  const WRITE_LAB_URL = 'https://web.shanbay.com/reading-next/app/write-lab/entry?bay_is_oinwv=true&shanbay_immersive_mode=true';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let toastTimer = 0;

  function showToast(message) {
    if (!refs.toast) return;
    window.clearTimeout(toastTimer);
    refs.toast.textContent = message;
    refs.toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
  }

  function formatQuoteDate(value) {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return '--';
    const month = Number(match[2]);
    if (month < 1 || month > 12) return '--';
    return `${MONTHS[month - 1]}.${match[3]}`;
  }

  function setQuoteUnavailable(message) {
    refs.quoteBox?.classList.remove('is-loading');
    refs.quoteBox?.classList.add('is-unavailable');
    if (refs.quoteDate) refs.quoteDate.textContent = '--';
    if (refs.quoteContent) refs.quoteContent.textContent = message;
    if (refs.quoteImage) refs.quoteImage.removeAttribute('src');
    if (refs.quoteLink) refs.quoteLink.href = QUOTE_FALLBACK_URL;
  }

  async function loadQuote() {
    const quote = await ShanbayApi.get('/weapps/dailyquote/quote/');
    if (!quote?.content) throw new Error('empty daily quote');
    if (refs.quoteContent) refs.quoteContent.textContent = quote.content;
    if (refs.quoteDate) refs.quoteDate.textContent = formatQuoteDate(quote.assign_date);
    if (refs.quoteLink) refs.quoteLink.href = quote.share_url || QUOTE_FALLBACK_URL;
    const imageUrl = quote.origin_img_urls?.[0] || quote.poster_img_urls?.[0];
    if (imageUrl && refs.quoteImage) {
      refs.quoteImage.src = imageUrl;
      refs.quoteImage.alt = quote.author ? `\u6bcf\u65e5\u4e00\u53e5\uff1a${quote.author}` : '\u6bcf\u65e5\u4e00\u53e5';
    }
    refs.quoteBox?.classList.remove('is-loading', 'is-unavailable');
    return quote;
  }

  async function loadChallenge() {
    const [logs, running] = await Promise.all([
      ShanbayApi.get('/campaign/campaign_logs'),
      ShanbayApi.get('/campaign/user_checkin_challenges_v2/running'),
    ]);
    let href = '';
    if (running?.group_rule && running.id) {
      href = `https://web.shanbay.com/word-next/campaign/${encodeURIComponent(running.id)}`;
    } else {
      href = logs?.objects?.find((item) => item?.url)?.url || '';
    }
    if (href && refs.entryChallenge) refs.entryChallenge.href = href;
    return { href };
  }

  async function openWriteLab(event) {
    event?.preventDefault();
    refs.writeLab?.classList.add('is-loading');
    try {
      const config = await ShanbayApi.get('/cas/ugc_switch', { code: 'read_writelab' });
      if (config?.status === 0) {
        window.location.href = WRITE_LAB_URL;
        return;
      }
      const end = config?.advise_deny_time_period?.end_time;
      void 0;
    } catch (error) {
      void 0;
    } finally {
      refs.writeLab?.classList.remove('is-loading');
    }
  }

  refs.writeLab?.addEventListener('click', openWriteLab);
  refs.writeLab?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') openWriteLab(event);
  });

  (async () => {
    ShanbayApi.markSource('loading');
    refs.quoteBox?.classList.add('is-loading');
    if (refs.quoteDate) refs.quoteDate.textContent = '--';
    if (refs.quoteContent) refs.quoteContent.textContent = '\u6b63\u5728\u8bfb\u53d6\u6bcf\u65e5\u4e00\u53e5\u2026';
    const [quoteResult, challengeResult] = await Promise.allSettled([
      loadQuote(),
      loadChallenge(),
    ]);
    if (quoteResult.status === 'fulfilled') {
      ShanbayApi.markSource('api');
    } else {
      const reason = quoteResult.reason?.message || 'daily quote unavailable';
      ShanbayApi.markSource('unavailable', { reason });
      setQuoteUnavailable(`\u6bcf\u65e5\u4e00\u53e5\u8bfb\u53d6\u5931\u8d25\uff1a${reason}`);
    }
    if (challengeResult.status === 'rejected') {
      console.warn('discover challenge API unavailable', challengeResult.reason?.message || challengeResult.reason);
    }
  })();
})();

  return () => {
    environment.cleanup();
  };
}
