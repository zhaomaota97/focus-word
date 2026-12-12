// Reverse-engineered from QuickLearnEntranceActivity, QuickLearningActivity,
// GroupViewStateManager, WordItemRender and QuickLearnApi. Browser-only I/O is
// routed through the existing legacy host adapter.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface QuickReviewControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountQuickReviewController(root: HTMLElement, controllerOptions: QuickReviewControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbeiDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });
  window.ShanbayApi = ShanbayApi;

  const refs = {
    entry: document.querySelector('#quickEntry'),
    cards: document.querySelector('#quickCards'),
    summary: document.querySelector('#quickSummary'),
    empty: document.querySelector('#groupEmpty'),
    learnGroup: document.querySelector('#groupQuickLearn'),
    bookName: document.querySelector('#bookName'),
    bookCover: document.querySelector('#bookCover'),
    turn: document.querySelector('#turnCount'),
    progressText: document.querySelector('#quickProgress'),
    bar: document.querySelector('#roundProgress'),
    start: document.querySelector('#startQuick'),
    list: document.querySelector('#quickListRecycler'),
    summaryList: document.querySelector('#summaryList'),
    learned: document.querySelector('#learnedCount'),
    current: document.querySelector('#cardsCurrent'),
    cardsTotal: document.querySelector('#cardsTotal'),
    next: document.querySelector('#nextGroup'),
    pre: document.querySelector('#preGroup'),
    nextTip: document.querySelector('#nextTip'),
    guide: document.querySelector('#swipeGuide'),
    toast: document.querySelector('#quickToast'),
    leave: document.querySelector('#quickLeave'),
    leaveSubtitle: document.querySelector('[data-android-id="com.shanbay.sentence:id/tv_relax_subtitle"]'),
    leaveLoading: document.querySelector('[data-android-id="com.shanbay.sentence:id/pb_relax_loading"]'),
    summaryCount: document.querySelector('#summaryCount'),
    summaryTime: document.querySelector('#summaryTime'),
    summaryTurn: document.querySelector('#summaryTurn'),
    summaryContinue: document.querySelector('#summaryContinue'),
    summaryCheckin: document.querySelector('#summaryCheckin'),
  };

  const IPP = 7;
  const FAVORITE_BUSINESS_ID = 6;
  const LABELS = {
    clickShow: '\u70b9\u51fb\u663e\u793a',
    favorite: '\u6536\u85cf',
    unfavorite: '\u53d6\u6d88\u6536\u85cf',
    simple: '\u592a\u7b80\u5355',
    unsimple: '\u53d6\u6d88\u7b80\u5355',
    dataFail: '\u6570\u636e\u52a0\u8f7d\u5931\u8d25',
    wordFail: '\u5355\u8bcd\u52a0\u8f7d\u5931\u8d25',
    uploading: '\u6b63\u5728\u4e3a\u4f60\u4e0a\u4f20\u5b66\u4e60\u8bb0\u5f55...',
    uploaded: '\u8bf7\u653e\u5fc3\uff0c\u4f60\u7684\u5355\u8bcd\u8fdb\u5ea6\u5df2\u7ecf\u6210\u529f\u4e0a\u4f20',
    uploadFail: '\u8bf7\u653e\u5fc3\uff0c\u8fdb\u5ea6\u5df2\u4fdd\u7559\uff0c\u4e0b\u6b21\u8054\u7f51\u4f1a\u81ea\u52a8\u540c\u6b65',
    favoriteDone: '\u5df2\u52a0\u5165\u751f\u8bcd\u672c',
  };

  let disposed = false;
  let materialBookId = '';
  let dictionaryId = '';
  let status: any = null;
  let page = 1;
  let pageWords: any[] = [];
  const handledByPage = new Map<number, Set<string>>();
  const groupsByPage = new Map<number, any[]>();
  const sessionLearnedIds = new Set<string>();
  const postedIds = new Set<string>();
  const sessionWords = new Map<string, any>();
  const simpleIds = new Set<string>();
  const favoriteIds = new Set<string>();
  let startedAt = Date.now();
  let toastTimer = 0;
  let loadSerial = 0;
  let busy = false;
  let audio = new globalThis.Audio();

  const setText = (node: Element | null, value: unknown) => { if (node) node.textContent = String(value ?? ''); };
  const setHidden = (node: Element | null, hidden: boolean) => { if (node) node.hidden = hidden; };
  const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const showToast = (message: string) => {
    window.clearTimeout(toastTimer);
    setText(refs.toast, message);
    refs.toast?.classList.add('is-visible');
    toastTimer = window.setTimeout(() => refs.toast?.classList.remove('is-visible'), 1600);
  };
  const get = (path: string) => ShanbayApi.request(path);
  const chooseAudio = (sound: any) => (sound?.audio_us_urls || [])[0] || (sound?.audio_uk_urls || [])[0] || sound?.audio_us_url || sound?.audio_uk_url || sound?.audio_def_cn_url || '';

  function groupedSenses(senses: any[]) {
    const ordered = [];
    const withExamples = senses.filter((sense) => Array.isArray(sense?.ext_example_ids) && sense.ext_example_ids.length);
    const remaining = senses.filter((sense) => !Array.isArray(sense?.ext_example_ids) || !sense.ext_example_ids.length);
    for (const sense of [...withExamples, ...remaining]) {
      let group = ordered.find((item) => item.pos === (sense.pos || ''));
      if (!group) ordered.push(group = { pos: sense.pos || '', definitions: [] });
      if (sense.definition_cn && !group.definitions.includes(sense.definition_cn)) group.definitions.push(sense.definition_cn);
    }
    return ordered.filter((group) => group.definitions.length);
  }

  function updateProgress(finished = Number(status?.finished_count || 0)) {
    const total = Number(status?.total_count || 0);
    setText(refs.turn, `\u7b2c${Number(status?.turn_count || 1)}\u8f6e`);
    setText(refs.progressText, `\u5237\u8bcd\u8fdb\u5ea6\uff1a${finished}/${total}\u8bcd`);
    const ratio = total > 0 ? Math.max(0, Math.min(1, finished / total)) : 0;
    if (refs.bar) refs.bar.style.transform = `scaleX(${ratio})`;
  }

  function updateGroupChrome() {
    const groupHandled = handledByPage.get(page) || new Set();
    setText(refs.learned, sessionLearnedIds.size || groupHandled.size);
    setText(refs.current, `${Math.max(0, (page - 1) * IPP)} / `);
    setText(refs.cardsTotal, pageWords.length);
    setHidden(refs.pre, page <= 1);
    const remaining = Math.max(0, Number(status?.total_count || 0) - Number(status?.finished_count || 0));
    const lastGroup = pageWords.length < IPP || (page - 1) * IPP + pageWords.length >= remaining;
    setText(refs.next, lastGroup ? '\u5b8c\u6210' : '\u4e0b\u4e00\u7ec4');
    setHidden(refs.nextTip, !lastGroup);
  }

  async function boot() {
    ShanbayApi.markSource('loading');
    try {
      const book = await get('/wordsapp/user_material_books/current');
      materialBookId = book.materialbook_id || book.materialbook?.id || '';
      dictionaryId = book.materialbook?.dictionary_id || 'eeyvu';
      if (!materialBookId) {
        setHidden(refs.empty, false);
        setHidden(refs.learnGroup, true);
        ShanbayApi.markSource('api');
        return;
      }
      status = await get(`/wordslearning/user_flash_learning/status?book_id=${encodeURIComponent(materialBookId)}&sync_learned=false`);
      if (disposed) return;
      setHidden(refs.empty, true);
      setHidden(refs.learnGroup, false);
      setText(refs.bookName, status.book?.name || book.materialbook?.name || '');
      if (refs.bookCover) {
        refs.bookCover.src = status.book?.icon_url || book.materialbook?.icon_url || '';
        refs.bookCover.hidden = !refs.bookCover.getAttribute('src');
      }
      updateProgress();
      ShanbayApi.markSource('api');
    } catch (error: any) {
      ShanbayApi.markSource('unavailable', { reason: error?.message });
      setHidden(refs.empty, false);
      setHidden(refs.learnGroup, true);
      void 0;
    }
  }

  async function loadDetails(ids: string[]) {
    if (!ids.length) return [];
    const [senseMap, checks] = await Promise.all([
      ShanbayApi.loadVocabSenses(ids, dictionaryId),
      get(`/wordscollection/words_check?vocab_ids=${encodeURIComponent(ids.join(','))}`).catch(() => ({ objects: [] })),
    ]);
    const collected = new Set((checks?.objects || []).filter((item: any) => Number(item.exists) === 1).map((item: any) => item.vocab_id));
    collected.forEach((id: string) => favoriteIds.add(id));
    return ids.map((id) => {
      const item: any = senseMap.get(id) || {};
      const allSenses = Array.isArray(item.senses) ? item.senses : [];
      const groups = groupedSenses(allSenses);
      const sound = item.sound || allSenses[0]?.sound || {};
      return {
        id,
        word: item.word || id,
        ipa: sound.ipa_us || sound.ipa_uk || '',
        audio: chooseAudio(sound),
        senses: groups.slice(0, 2),
        collected: collected.has(id),
        simple: simpleIds.has(id),
        viewed: false,
      };
    });
  }

  function cardMarkup(word: any, index: number) {
    const first = word.senses[0] || { pos: '', definitions: [] };
    const second = word.senses[1] || null;
    const number = (page - 1) * IPP + index + 1;
    return `<article class="quick-card" data-item-id="${escapeHtml(word.id)}" data-item-index="${number}">
      <button class="quick-card__action quick-card__action--favorite" type="button" data-android-id="com.shanbay.sentence:id/bl_favorite"><span data-android-id="com.shanbay.sentence:id/tv_favorite">${LABELS.favorite}</span></button>
      <button class="quick-card__action quick-card__action--simple" type="button" data-android-id="com.shanbay.sentence:id/bl_simple"><span data-android-id="com.shanbay.sentence:id/tv_delete">${LABELS.simple}</span></button>
      <div class="quick-card__content" data-android-id="com.shanbay.sentence:id/card_content">
        <div class="quick-card__index" data-android-id="com.shanbay.sentence:id/bl_word_index"><img data-android-id="com.shanbay.sentence:id/iv_star" src="/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_star.webp" alt=""><span data-android-id="com.shanbay.sentence:id/tv_word_index">${index + 1}</span></div>
        <div class="quick-card__main" data-android-id="com.shanbay.sentence:id/cl_content">
          <div class="quick-card__word"><strong data-android-id="com.shanbay.sentence:id/tv_word">${escapeHtml(word.word)}</strong><small data-android-id="com.shanbay.sentence:id/tv_phonetic">${word.ipa ? `/${escapeHtml(word.ipa)}/` : ''}</small></div>
          <span class="quick-card__sense-part quick-card__sense-part--1" data-android-id="com.shanbay.sentence:id/tv_sense_part_1">${escapeHtml(first.pos)}</span>
          <span class="quick-card__sense quick-card__sense--1" data-android-id="com.shanbay.sentence:id/tv_sense_1">${escapeHtml(first.definitions.join('\uff0c'))}</span>
          <span class="quick-card__sense-part quick-card__sense-part--2" data-android-id="com.shanbay.sentence:id/tv_sense_part_2">${escapeHtml(second?.pos || '')}</span>
          <span class="quick-card__sense quick-card__sense--2" data-android-id="com.shanbay.sentence:id/tv_sense_2">${escapeHtml(second?.definitions.join('\uff0c') || '')}</span>
          <button class="quick-card__hit quick-card__hit--audio" type="button" aria-label="\u5355\u8bcd\u53d1\u97f3" data-android-id="com.shanbay.sentence:id/audio_hot_area"></button>
          <button class="quick-card__hit quick-card__hit--sense" type="button" aria-label="\u663e\u793a\u91ca\u4e49" data-android-id="com.shanbay.sentence:id/sense_hot_area"></button>
          <button class="quick-card__reveal" type="button" data-android-id="com.shanbay.sentence:id/view_shadow">${LABELS.clickShow}</button>
          <button class="quick-card__detail" type="button" aria-label="\u5355\u8bcd\u8be6\u60c5" data-android-id="com.shanbay.sentence:id/detail_hot_area"><img data-android-id="com.shanbay.sentence:id/iv_detail_arrow" src="/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_arrow_right_v2.webp" alt=""></button>
          <i class="quick-card__line quick-card__line--all" data-android-id="com.shanbay.sentence:id/line_pass_all"></i>
          <i class="quick-card__line quick-card__line--word" data-android-id="com.shanbay.sentence:id/line_pass_word"></i>
        </div>
        <img class="quick-card__select" data-android-id="com.shanbay.sentence:id/iv_select_icon" src="/apk-resources/res/drawable-xxhdpi/biz_words_study_icon_unselect.webp" alt="">
      </div>
    </article>`;
  }

  function applyStoredState(card: Element, word: any) {
    if (simpleIds.has(word.id)) {
      card.classList.add('is-easy');
      setText(card.querySelector('[data-android-id="com.shanbay.sentence:id/tv_delete"]'), LABELS.unsimple);
    }
    if (favoriteIds.has(word.id)) {
      card.classList.add('is-favorite');
      setText(card.querySelector('[data-android-id="com.shanbay.sentence:id/tv_favorite"]'), LABELS.unfavorite);
    }
  }

  function renderCards(words: any[]) {
    if (!refs.list) return;
    refs.list.innerHTML = words.map(cardMarkup).join('');
    refs.list.querySelectorAll('.quick-card').forEach((card, index) => {
      const word = words[index];
      applyStoredState(card, word);
      bindCard(card, word);
    });
    updateGroupChrome();
  }

  function renderSummary() {
    if (!refs.summaryList) return;
    const words = [...sessionWords.values()];
    refs.summaryList.innerHTML = words.map((word, index) => cardMarkup(word, index).replace('class="quick-card"', 'class="quick-card is-revealed is-summary"')).join('');
    refs.summaryList.querySelectorAll('.quick-card').forEach((card, index) => {
      const word = words[index];
      applyStoredState(card, word);
      bindCard(card, word, true);
    });
    setText(refs.summaryCount, words.length);
    setText(refs.summaryTime, Math.max(1, Math.floor((Date.now() - startedAt) / 60000)));
    setText(refs.summaryTurn, Number(status?.turn_count || 1));
    const canCheckin = Number(status?.today_finished_count || 0) >= Number(status?.uc_required_count || 30);
    refs.summaryCheckin?.classList.toggle('is-disabled', !canCheckin);
    refs.summaryCheckin?.setAttribute('aria-disabled', canCheckin ? 'false' : 'true');
  }

  function playWord(word: any) {
    if (!word.audio) return;
    if (audio.src.endsWith(word.audio) && !audio.paused) {
      audio.pause();
      return;
    }
    audio.pause();
    audio = new globalThis.Audio(word.audio);
    void audio.play().catch(() => undefined);
  }

  function markLearned(word: any) {
    sessionLearnedIds.add(word.id);
    sessionWords.set(word.id, word);
    const handled = handledByPage.get(page) || new Set();
    handled.add(word.id);
    handledByPage.set(page, handled);
    updateGroupChrome();
  }

  function revealCard(card: Element, word: any) {
    card.classList.add('is-revealed');
    word.viewed = true;
    markLearned(word);
  }

  function toggleReveal(card: Element, word: any) {
    if (card.classList.contains('is-revealed')) card.classList.remove('is-revealed');
    else revealCard(card, word);
  }

  async function toggleFavorite(card: Element, word: any) {
    const next = !favoriteIds.has(word.id);
    try {
      if (next) await ShanbayApi.post('/wordscollection/words', { vocab_id: word.id, book_type: FAVORITE_BUSINESS_ID });
      else await ShanbayApi.request(`/wordscollection/words?book_type=${FAVORITE_BUSINESS_ID}`, { method: 'DELETE', body: JSON.stringify({ vocab_ids: [word.id] }) });
      if (next) favoriteIds.add(word.id); else favoriteIds.delete(word.id);
      card.classList.toggle('is-favorite', next);
      setText(card.querySelector('[data-android-id="com.shanbay.sentence:id/tv_favorite"]'), next ? LABELS.unfavorite : LABELS.favorite);
      if (next) void 0;
    } catch (error: any) {
      void 0;
    }
  }

  async function toggleSimple(card: Element, word: any) {
    const next = !simpleIds.has(word.id);
    try {
      await ShanbayApi.post('/wordslearning/user_flash_learning/simple_items', { item_ids: [word.id], book_id: materialBookId, action: next ? 1 : 2 });
      if (next) simpleIds.add(word.id); else simpleIds.delete(word.id);
      card.classList.toggle('is-easy', next);
      setText(card.querySelector('[data-android-id="com.shanbay.sentence:id/tv_delete"]'), next ? LABELS.unsimple : LABELS.simple);
      if (next) {
        markLearned(word);
      }
    } catch (error: any) {
      void 0;
    }
  }

  function bindCard(card: Element, word: any, summary = false) {
    const content = card.querySelector('.quick-card__content');
    const reveal = card.querySelector('.quick-card__reveal');
    const sense = card.querySelector('[data-android-id="com.shanbay.sentence:id/sense_hot_area"]');
    const audioHit = card.querySelector('[data-android-id="com.shanbay.sentence:id/audio_hot_area"]');
    const detail = card.querySelector('[data-android-id="com.shanbay.sentence:id/detail_hot_area"]');
    const favorite = card.querySelector('[data-android-id="com.shanbay.sentence:id/bl_favorite"]');
    const simple = card.querySelector('[data-android-id="com.shanbay.sentence:id/bl_simple"]');
    reveal?.addEventListener('click', () => revealCard(card, word));
    sense?.addEventListener('click', () => toggleReveal(card, word));
    audioHit?.addEventListener('click', () => playWord(word));
    detail?.addEventListener('click', () => controllerOptions.navigateInternal(`/search?q=${encodeURIComponent(word.word)}&vocab_id=${encodeURIComponent(word.id)}&from=quick-review`));
    favorite?.addEventListener('click', () => void toggleFavorite(card, word));
    simple?.addEventListener('click', () => void toggleSimple(card, word));
    if (summary) return;

    let startX: number | null = null;
    let startY: number | null = null;
    let dx = 0;
    const finish = async () => {
      if (startX == null) return;
      const distance = dx;
      startX = null;
      startY = null;
      dx = 0;
      if (content) content.style.transform = '';
      if (distance <= -48) await toggleSimple(card, word);
      else if (distance >= 48) await toggleFavorite(card, word);
    };
    content?.addEventListener('pointerdown', (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('button[data-android-id$="view_shadow"],button[data-android-id$="detail_hot_area"]')) return;
      startX = event.clientX;
      startY = event.clientY;
    });
    content?.addEventListener('pointermove', (event: PointerEvent) => {
      if (startX == null || startY == null) return;
      const nextDx = event.clientX - startX;
      const nextDy = event.clientY - startY;
      if (Math.abs(nextDy) > Math.abs(nextDx) && Math.abs(nextDy) > 12) return;
      dx = Math.max(-96, Math.min(96, nextDx));
      content.style.transform = `translateX(${dx}px)`;
    });
    content?.addEventListener('pointerup', () => void finish());
    content?.addEventListener('pointercancel', () => { startX = null; startY = null; dx = 0; if (content) content.style.transform = ''; });
  }

  async function loadGroup(targetPage = 1, force = false) {
    if (!materialBookId) return void 0;
    const serial = ++loadSerial;
    try {
      page = Math.max(1, targetPage);
      let words = groupsByPage.get(page);
      if (!words || force) {
        const payload = await get(`/wordslearning/user_flash_learning/items?book_id=${encodeURIComponent(materialBookId)}&page=${page}&ipp=${IPP}`);
        if (serial !== loadSerial || disposed) return;
        const ids = (payload.items || []).map((item: any) => item.item_id).filter(Boolean);
        words = await loadDetails(ids);
        if (serial !== loadSerial || disposed) return;
        groupsByPage.set(page, words);
      }
      pageWords = words;
      renderCards(pageWords);
      if (!pageWords.length) showSummary();
      ShanbayApi.markSource('api');
    } catch (error: any) {
      if (serial !== loadSerial || disposed) return;
      ShanbayApi.markSource('unavailable', { reason: error?.message });
      void 0;
    }
  }

  async function postIds(ids: string[]) {
    const unique = [...new Set(ids.filter(Boolean).filter((id) => !postedIds.has(id)))];
    if (!unique.length) return;
    const learningTime = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
    await ShanbayApi.post('/wordslearning/user_flash_learning/items', {
      book_id: materialBookId,
      item_ids: unique,
      learning_time: learningTime,
    });
    unique.forEach((id) => {
      postedIds.add(id);
      sessionLearnedIds.add(id);
      const word = pageWords.find((entry) => entry.id === id);
      if (word) sessionWords.set(id, word);
    });
    try {
      const refreshed = await get(`/wordslearning/user_flash_learning/status?book_id=${encodeURIComponent(materialBookId)}&sync_learned=false`);
      if (refreshed?.book) status = refreshed;
    } catch {}
    updateProgress();
    updateGroupChrome();
  }

  function showSummary() {
    if (disposed) return;
    setHidden(refs.cards, true);
    setHidden(refs.entry, true);
    setHidden(refs.summary, false);
    renderSummary();
  }

  function openLeaveDialog() {
    if (!refs.leave) return;
    refs.leave.hidden = false;
    setText(refs.leaveSubtitle, LABELS.uploading);
    setHidden(refs.leaveLoading, false);
    const handled = [...(handledByPage.get(page) || [])];
    void postIds(handled).then(() => {
      setText(refs.leaveSubtitle, LABELS.uploaded);
      setHidden(refs.leaveLoading, true);
    }).catch(() => {
      setText(refs.leaveSubtitle, LABELS.uploadFail);
      setHidden(refs.leaveLoading, true);
    });
  }

  refs.start?.addEventListener('click', () => {
    setHidden(refs.entry, true);
    setHidden(refs.cards, false);
    startedAt = Date.now();
    setHidden(refs.guide, false);
    void loadGroup(1);
  });
  document.querySelector('#entryBack')?.addEventListener('click', () => controllerOptions.navigateInternal('/'));
  document.querySelector('#emptyChooseBook')?.addEventListener('click', () => controllerOptions.navigateInternal('/book-store'));
  document.querySelector('#changeBook')?.addEventListener('click', () => controllerOptions.navigateInternal('/my-wordbook'));
  document.querySelector('#cardsBack')?.addEventListener('click', openLeaveDialog);
  document.querySelector('#quickSearch')?.addEventListener('click', () => controllerOptions.navigateInternal('/search'));
  document.querySelector('#quickHelp')?.addEventListener('click', () => window.open('https://web.shanbay.com/cms/articles/brsmtq?shanbay_immersive_mode=true', '_blank', 'noopener'));
  document.querySelector('#cardsCancel')?.addEventListener('click', () => {});
  document.querySelector('#editFinish')?.addEventListener('click', () => {});
  refs.pre?.addEventListener('click', () => { if (!busy && page > 1) void loadGroup(page - 1); });
  refs.next?.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try {
      const ids = pageWords.map((word) => word.id);
      await postIds(ids);
      const remainingAfter = Math.max(0, Number(status?.total_count || 0) - Number(status?.finished_count || 0));
      if (!remainingAfter || pageWords.length < IPP) showSummary();
      else await loadGroup(page + 1);
    } catch (error: any) {
      void 0;
    } finally {
      busy = false;
    }
  });
  refs.guide?.addEventListener('click', () => setHidden(refs.guide, true));
  document.querySelector('#quickStay')?.addEventListener('click', () => setHidden(refs.leave, true));
  document.querySelector('#quickLeaveConfirm')?.addEventListener('click', () => {
    setHidden(refs.leave, true);
    if (sessionLearnedIds.size) showSummary();
    else {
      setHidden(refs.cards, true);
      setHidden(refs.entry, false);
      page = 1;
      groupsByPage.clear();
      void boot();
    }
  });
  document.querySelector('#summaryBack')?.addEventListener('click', () => {
    setHidden(refs.summary, true);
    setHidden(refs.entry, false);
    page = 1;
    groupsByPage.clear();
    void boot();
  });
  refs.summaryContinue?.addEventListener('click', () => {
    setHidden(refs.summary, true);
    setHidden(refs.cards, false);
    void loadGroup(page + 1);
  });
  refs.summaryCheckin?.addEventListener('click', () => {
    if (refs.summaryCheckin?.getAttribute('aria-disabled') === 'true') return;
    controllerOptions.navigateInternal('/checkin');
  });

  void boot();
  return () => {
    disposed = true;
    window.clearTimeout(toastTimer);
    audio.pause();
    environment.cleanup();
  };
}

