// Generated from the reverse-engineered exam-articles.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface ExamArticlesControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountExamArticlesController(root: HTMLElement, controllerOptions: ExamArticlesControllerOptions): () => void {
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

(() => {
  const yearHost = document.querySelector('.sc-cOaiZO');
  const slide = document.querySelector('.swiper-slide');
  const levelLabel = document.querySelector('.sc-clsGLE');
  let level = 1;
  let toastTimer = 0;

  function showToast(message) {
    let toast = document.querySelector('#examToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'examToast';
      toast.className = 'exam-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function openArticle(article) {
    if (!article?.id) return;
    window.location.href = `/shanbay-web/postgraduate/camp/partner/exam-article-v2/${encodeURIComponent(article.id)}?shanbay_immersive_mode=true&bay_is_oinwv=true`;
  }

  function articleCard(article, template) {
    const card = template.cloneNode(true);
    if (card.firstChild) card.firstChild.nodeValue = article.title || '--';
    card.dataset.articleId = article.id || '';
    card.dataset.articleStatus = String(article.status ?? '');
    card.addEventListener('click', () => openArticle(article));
    return card;
  }

  function renderArticles(articles, template) {
    if (!template) throw new Error('article template missing');
    if (!articles.length) {
      slide.innerHTML = '<div class="exam-loading">\u6682\u65e0\u771f\u9898\u6587\u7ae0</div>';
      return;
    }
    slide.replaceChildren(...articles.map((article) => articleCard(article, template)));
  }

  function renderYears(years, selectedYear) {
    const template = yearHost.firstElementChild.cloneNode(true);
    yearHost.replaceChildren(...years.map((year) => {
      const button = template.cloneNode(true);
      button.textContent = year;
      button.className = `sc-AzfvX ${year === selectedYear ? 'cORAgS' : 'ihAjti'}`;
      button.dataset.year = year;
      button.addEventListener('click', () => loadArticles(year));
      return button;
    }));
  }

  async function loadArticles(year) {
    const template = slide.querySelector('.sc-eggLLm.fJqmnV')?.cloneNode(true);
    slide.innerHTML = '<div class="exam-loading">\u6b63\u5728\u8bfb\u53d6\u771f\u9898\u6587\u7ae0\u2026</div>';
    const payload = await ShanbayApi.get('/postgraduate/partner/v2/articles', { level, year });
    const articles = payload?.objects || [];
    renderArticles(articles, template);
    renderYears([...yearHost.children].map((node) => node.dataset.year), year);
    ShanbayApi.markSource('api');
  }

  async function loadYears() {
    ShanbayApi.markSource('loading');
    yearHost.innerHTML = '<div class="exam-loading">\u6b63\u5728\u8bfb\u53d6\u5e74\u4efd\u2026</div>';
    const payload = await ShanbayApi.get('/postgraduate/partner/v2/articles_years', { level });
    const years = [...(payload?.objects || [])]
      .filter((year) => /^\d{4}$/.test(String(year)))
      .sort((a, b) => Number(b) - Number(a));
    if (!years.length) throw new Error('article years are empty');
    const preferred = years[0];
    renderYears(years, preferred);
    await loadArticles(preferred);
  }

  document.querySelector('.navigation-nav-back')?.addEventListener('click', () => { location.href = './index.html'; });

  levelLabel?.addEventListener('click', async () => {
    level = level === 1 ? 2 : 1;
    levelLabel.textContent = level === 1 ? '\u82f1\u8bed\u4e00' : '\u82f1\u8bed\u4e8c';
    try {
      await loadYears();
    } catch (error) {
      ShanbayApi.markSource('unavailable', { reason: error.message });
      void 0;
    }
  });

  loadYears().catch((error) => {
    ShanbayApi.markSource('unavailable', { reason: error.message });
    slide.innerHTML = `<div class="exam-loading">\u771f\u9898\u6587\u7ae0\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}</div>`;
    yearHost.innerHTML = '';
    void 0;
  });
})();

  return () => {
    environment.cleanup();
  };
}
