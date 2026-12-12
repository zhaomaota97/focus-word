// Native EasyReviewActivityV2 landing flow.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface EasyReviewControllerOptions extends LegacyNavigationOptions { queryClient: QueryClient; }

export function mountEasyReviewController(root: HTMLElement, options: EasyReviewControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, options);
  const document = environment.document;
  const window = environment.window;
  const ShanbayApi = createLegacyShanbayApi({ queryClient: options.queryClient, onSource(source, detail) { document.documentElement.dataset.shanbayDataSource = source; window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } })); } });
  const film = document.querySelector('#filmReviewCard');
  const sentence = document.querySelector('#sentenceReviewCard');
  const sentenceImage = document.querySelector('#sentenceReviewImage');
  const tandem = document.querySelector('#tandemLearnCard');
  const toast = document.querySelector('#reviewToast');
  let timer = 0;
  let sentenceStatus = null;
  const showToast = (message) => { clearTimeout(timer); toast.textContent = message; toast.classList.add('is-visible'); timer = setTimeout(() => toast.classList.remove('is-visible'), 1800); };
  const currentBookId = async () => { const current = await ShanbayApi.get('/wordsapp/user_material_books/current'); return current.materialbook_id || current.materialbook?.id || ''; };
  async function boot() {
    ShanbayApi.markSource('loading');
    try {
      const bookId = await currentBookId();
      if (!bookId) throw new Error('current material book id missing');
      const [status, cross] = await Promise.all([
        ShanbayApi.get('/wordsapp/sentence_review/status', { material_book_id: bookId }).catch(() => null),
        ShanbayApi.get('/abc/applets/cross_learning/status').catch(() => null),
      ]);
      sentenceStatus = status;
      if (!status || status.status === 2) sentence.hidden = true;
      else {
        sentence.hidden = false;
        const active = status.status === 1;
        sentenceImage.src = active ? '/apk-resources/res/drawable-xxhdpi/biz_words_icon_easy_review_sentence_active.webp' : '/apk-resources/res/drawable-xxhdpi/biz_words_icon_easy_review_sentence_inactive.webp';
        sentence.setAttribute('aria-label', active ? '\u771f\u9898\u4f8b\u53e5\u56de\u987e' : (status.msg || '\u771f\u9898\u4f8b\u53e5\u56de\u987e\uff0c\u6682\u65e0\u53ef\u590d\u4e60\u5355\u8bcd'));
      }
      tandem.hidden = !cross || cross.status === 1;
      ShanbayApi.markSource('api');
    } catch (error) {
      sentence.hidden = true;
      tandem.hidden = true;
      ShanbayApi.markSource('unavailable', { reason: error.message });
      void 0;
    }
  }
  film.addEventListener('click', () => options.navigateInternal('/easy-review/film'));
  sentence.addEventListener('click', () => {
    if (sentenceStatus?.status === 1) options.navigateInternal('/easy-review/sentence');
    else if (sentenceStatus?.status === 0) void 0;
  });
  tandem.addEventListener('click', () => options.navigateInternal('/reading'));
  document.querySelector('#reviewBack').addEventListener('click', () => environment.history.back());
  boot();
  return () => { clearTimeout(timer); environment.cleanup(); };
}
