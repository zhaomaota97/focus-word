// Generated from the reverse-engineered writing-correction.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WritingCorrectionControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWritingCorrectionController(root: HTMLElement, controllerOptions: WritingCorrectionControllerOptions): () => void {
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
  const appRoot = document.querySelector('#root');
  const mainView = appRoot?.querySelector(':scope > .navigation-view');
  const upgradeOverlay = appRoot?.querySelector(':scope > .sc-clsGLE');
  const questionSelect = document.querySelector('#writingQuestionSelect');
  const selectedTemplate = document.querySelector('#writingQuestionSelectedTemplate');
  if (upgradeOverlay) upgradeOverlay.hidden = true;

  function setQuestionSelectVisible(visible) {
    if (mainView) mainView.hidden = visible;
    if (upgradeOverlay) upgradeOverlay.hidden = visible;
    if (questionSelect) questionSelect.hidden = !visible;
    window.scrollTo(0, 0);
  }

  document.querySelector('.sc-eggLLm.dprfkw')?.addEventListener('click', () => setQuestionSelectVisible(true));

  questionSelect?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('.navigation-nav-back, .cancel-btn')) {
      event.preventDefault();
      setQuestionSelectVisible(false);
      return;
    }
    const type = target.closest('.sc-jcUlRr.kMRuJq:first-child .sc-eCVOhK');
    if (type) {
      questionSelect.querySelectorAll('.sc-jcUlRr.kMRuJq:first-child .sc-eCVOhK').forEach((item) => {
        item.classList.toggle('cmAhy', item === type);
        item.classList.toggle('hzgdDp', item !== type);
      });
      return;
    }
    const year = target.closest('.sc-jcUlRr.kMRuJq:nth-child(2) .sc-eCVOhK');
    if (year && selectedTemplate) {
      const content = questionSelect.querySelector('.sc-jLfeYt.ktdtkh');
      if (content) content.replaceWith(...Array.from(selectedTemplate.cloneNode(true).childNodes));
      window.scrollTo(0, 0);
      return;
    }
    if (target.closest('.sc-UwFBs.jRnzmm:not(.disabled)')) setQuestionSelectVisible(false);
  });

  const showUpgrade = () => { if (upgradeOverlay) upgradeOverlay.hidden = false; };
  document.querySelector('.sc-gWHiUp.eblDRw')?.addEventListener('click', showUpgrade);
  document.querySelector('.sell-entry')?.addEventListener('click', showUpgrade);
  document.querySelector('.know-btn')?.addEventListener('click', () => {
    if (upgradeOverlay) upgradeOverlay.hidden = true;
  });
  document.querySelector('.help-btn')?.addEventListener('click', () => {
    controllerOptions.navigateLegacy('https://web.shanbay.com/words/app/feedback?shanbay_immersive_mode=true');
  });
})();

  return () => {
    environment.cleanup();
  };
}
