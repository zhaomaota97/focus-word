// Generated from the reverse-engineered practice.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PracticeControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPracticeController(root: HTMLElement, controllerOptions: PracticeControllerOptions): () => void {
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
  const ROUTES = [
    { label: '\u77ed\u6587\u586b\u8bcd', href: './cloze.html' },
    { label: '\u968f\u8eab\u542c', href: './walkman.html' },
    { label: '\u5355\u8bcd\u4e32\u8bb2', href: './wrongbook.html' },
    { label: '\u8003\u7814\u4f5c\u6587\u6279\u6539', href: './writing-correction.html' },
    { label: '\u8003\u7814\u590d\u8bd5\u53e3\u8bed', href: './speaking.html' },
  ];
  let toastTimer = 0;

  function showToast(message) {
    let toast = document.querySelector('#practiceToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'practiceToast';
      toast.className = 'practice-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function findTodayCard() {
    return [...document.querySelectorAll('div')].find((node) => (
      String(node.className).includes('h-[184px]')
      && String(node.className).includes('w-[198px]')
      && node.textContent.includes('\u4eca\u65e5\u5b66\u4e60\u6570\u636e')
    )) || null;
  }

  function setBar(bar, value, max) {
    const valueNode = bar.querySelector('span');
    if (valueNode) valueNode.textContent = String(value);
    const fill = bar.querySelector('.absolute.bottom-0.w-full.rounded-t');
    if (fill) {
      const ratio = max > 0 ? value / max : 0;
      fill.style.height = `${Math.max(3, Math.round(ratio * 47))}px`;
    }
  }

  function setUnknown(container, value) {
    const span = container?.querySelector('span');
    if (!span) return;
    const text = span.textContent;
    span.textContent = `${text.replace(/\s+\d+$/, '')} ${value}`;
  }

  function resetLearningData() {
    const card = findTodayCard();
    if (card) {
      card.querySelectorAll('.relative.w-10.rounded-t-md span').forEach((node) => { node.textContent = '--'; });
      card.querySelectorAll('[class*="mt-0.5"] .relative.w-10 span').forEach((node) => { node.textContent = '--'; });
      card.querySelectorAll('.flex.items-center.gap-1 > span').forEach((node) => {
        if (node.textContent && !node.textContent.includes('\u4eca\u65e5\u5b66\u4e60\u6570\u636e')) {
          node.textContent = node.textContent.replace(/\s+\d+$/, ' --');
        }
      });
    }
    const progress = document.querySelector('.captured-progress-card');
    progress?.querySelectorAll('.captured-progress-legend b, .captured-progress-ring .mathNum').forEach((node) => { node.textContent = '--'; });
    const ring = progress?.querySelector('.captured-progress-ring');
    if (ring) ring.style.background = 'conic-gradient(#e9eeec 0 100%, #f0f2f3 100%)';
  }

  function renderLearningData(stats, progress) {
    const card = findTodayCard();
    if (!card || !stats) return;
    const newInfo = stats.new_words_classification || {};
    const review = stats.review_classification || {};
    const newCount = Number(newInfo.new_count || 0);
    const newKnow = Number(newInfo.new_know_count || 0);
    const reviewCount = Number(review.review_a_count || 0) + Number(review.review_b_count || 0) + Number(review.review_c_count || 0);
    const reviewUnknown = Number(review.review_b_count || 0) + Number(review.review_c_count || 0);
    const max = Math.max(newCount, reviewCount, 1);
    const bars = [...card.querySelectorAll('.relative.w-10.rounded-t-md')];
    if (bars[0]) setBar(bars[0], newCount, max);
    if (bars[1]) setBar(bars[1], reviewCount, max);
    const labels = [...card.querySelectorAll('[class*="mt-0.5"] .relative.w-10 span')];
    if (labels[0]) labels[0].textContent = `\u65b0\u8bcd ${newCount}`;
    if (labels[1]) labels[1].textContent = `\u590d\u4e60\u8bcd ${reviewCount}`;
    const unknown = [...card.querySelectorAll('.flex.items-center.gap-1')].filter((node) => node.textContent.includes('\u4e0d\u8ba4\u8bc6'));
    setUnknown(unknown[0], Math.max(0, newCount - newKnow));
    setUnknown(unknown[1], reviewUnknown);

    const progressCard = document.querySelector('.captured-progress-card');
    if (!progressCard || !progress?.learning_items_counts) return;
    const counts = progress.learning_items_counts.map((value) => Number(value || 0));
    const simple = Number(progress.simple_learned_items_count || 0);
    const total = counts.reduce((sum, value) => sum + value, 0) + simple + Number(progress.unlearned_items_count || 0);
    const weighted = counts.reduce((sum, value, index) => sum + value * (index + 1), 0) + simple * 5;
    const average = total > 0 ? (weighted / total) : 0;
    const legend = [...progressCard.querySelectorAll('.captured-progress-legend > div')];
    const values = [
      Number(progress.unlearned_items_count || 0),
      simple,
      ...counts,
    ];
    legend.forEach((row, index) => {
      const node = row.querySelector('b');
      if (node && values[index] !== undefined) node.textContent = String(values[index]);
    });
    const ring = progressCard.querySelector('.captured-progress-ring');
    if (ring) ring.style.background = `conic-gradient(#21c6a4 0 ${average}%, #f0f2f3 ${average}% 100%)`;
  }

  function wireRoutes() {
    ROUTES.forEach((route) => {
      [...document.querySelectorAll('div,button,a')].forEach((node) => {
        if (String(node.textContent || '').trim() === route.label) node.dataset.practiceRoute = route.href;
      });
    });
    document.addEventListener('click', (event) => {
      let node = event.target;
      while (node && node !== document.body) {
        const text = String(node.textContent || '').trim();
        const route = ROUTES.find((item) => text === item.label);
        if (route) {
          event.preventDefault();
          window.location.href = route.href;
          return;
        }
        node = node.parentElement;
      }
    });
  }

  async function boot() {
    ShanbayApi.markSource('loading');
    resetLearningData();
    try {
      const current = await ShanbayApi.get('/wordsapp/user_material_books/current');
      const bookId = current.materialbook_id || current.materialbook?.id;
      if (!bookId) throw new Error('current material book id missing');
      const [stats, progress] = await Promise.all([
        ShanbayApi.get('/wordsapp/learning_statistics/daily'),
        ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/words/learning_progress`),
      ]);
      renderLearningData(stats, progress);
      ShanbayApi.markSource('api');
    } catch (error) {
      ShanbayApi.markSource('unavailable', { reason: error.message });
      void 0;
    }
  }

  wireRoutes();
  boot();
})();

  return () => {
    environment.cleanup();
  };
}
