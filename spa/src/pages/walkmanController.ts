// Native walkman ported from NiceListenEnterActivity, NiceListenLearningActivity,
// ListenLearningDataFetcher, ListenPlayer and the jf/* playback strategies.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface WalkmanControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountWalkmanController(root: HTMLElement, controllerOptions: WalkmanControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
  const navigator = globalThis.navigator;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbayDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });
  window.ShanbayApi = ShanbayApi;

  const refs = {
    entry: document.querySelector('#entryView'),
    player: document.querySelector('#playerView'),
    cards: document.querySelector('#modeCards'),
    start: document.querySelector('#startPlay'),
    due: document.querySelector('#dueDate'),
    modePill: document.querySelector('#modePill'),
    pillScope: document.querySelector('#modePill [data-android-id$="tv_scape_item"]'),
    word: document.querySelector('#playerWord'),
    ipa: document.querySelector('#playerIpa'),
    ai: document.querySelector('#aiText'),
    aiBox: document.querySelector('#aiBox'),
    aiContent: document.querySelector('#aiContent'),
    aiPanel: document.querySelector('#aiContentPanel'),
    track: document.querySelector('#trackCount'),
    prev: document.querySelector('#prevTrack'),
    next: document.querySelector('#nextTrack'),
    play: document.querySelector('#playToggle'),
    playIcon: document.querySelector('#playIcon'),
    wave: document.querySelector('#waveform'),
    toast: document.querySelector('#walkmanToast'),
    sceneDialog: document.querySelector('#sceneDialog'),
    settingDialog: document.querySelector('#settingDialog'),
    sceneLabel: document.querySelector('.scene-label'),
    noAi: document.querySelector('.player-no-ai'),
  };

  const PLAYING_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_icon_player_playing_nice.webp';
  const STOPPING_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_icon_player_stopping_nice.webp';
  const AI_TIP_AUDIO = '/apk-resources/assets/audio/biz_words_walkman_next_tip.mp3';
  const VOICE_ANIMATION = '/apk-resources/assets/anim/biz_words_walkman_anim_voice.json';
  const CONTENT_SELECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_icon_play_content_selected_nice.webp';
  const CONTENT_UNSELECTED_ICON = '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_icon_play_content_unselected_nice.webp';
  const SCENES = [
    // ListenLearningPlayerService.mNiceBgMusicMap + NiceAiWalkManPage.O
    { image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_scene_bg_0.webp', audio: '/apk-resources/assets/audio/biz_words_walkman_audio_sleep_wave.mp3' },
    { image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_scene_bg_1.webp', audio: '/apk-resources/assets/biz_words_walkman_sleep_rain.mp4' },
    { image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_scene_bg_2.webp', audio: '/apk-resources/assets/audio/biz_words_walkman_audio_sleep_firefly.mp3' },
    { image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_scene_bg_3.webp', audio: '/apk-resources/assets/biz_words_walkman_sleep_fire.mp4' },
  ];
  const MODES = [
    { type: 7, title: '原声例句', desc: '英美影视&歌曲原声', image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_film_cover.webp' },
    { type: 6, title: 'AI讲词', desc: '趣味讲解释义&用法', image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_ai_cover.webp' },
    { type: 2, title: '英文听写', desc: '听发音 写单词&释义', image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_en_cover.webp' },
    { type: 3, title: '中文听写', desc: '听释义 写单词', image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_cn_cover.webp' },
    { type: 4, title: '睡眠听', desc: '助眠场景轻松听', image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_sleep_cover.webp' },
    { type: 5, title: '免费听', desc: '更多免费听力内容', image: '/apk-resources/res/drawable-xxhdpi/biz_words_walkman_nice_free_cover.webp' },
  ];
  const BOOK_SCOPES = [
    { id: 0, label: '今日新词', type: 'new' },
    { id: 1, label: '今日复习', type: 'review' },
    { id: 2, label: '全部单词', type: 'all' },
    { id: 3, label: '全部未学', type: 'unlearned' },
    { id: 4, label: '全部已学', type: 'learned' },
    { id: 5, label: '全部简单词', type: 'simple' },
  ];
  const FAVORITE_SCOPES = [
    { id: 6, label: '今日新词', type: 'favorite_today' },
    { id: 7, label: '在学单词', type: 'favorite_learning' },
    { id: 8, label: '未学单词', type: 'favorite_unlearned' },
    { id: 9, label: '简单词', type: 'favorite_simple' },
  ];

  const SETTINGS_STORAGE_KEY = 'shanbei.walkman.settings.v1';
  const CONTENT_KEYS = ['word', 'spell', 'sense', 'example'];
  const defaultContent = (mode) => mode === 7 ? [true, false, false, true] : [true, true, true, true];
  const defaultSettings = (mode) => ({
    repeatCount: mode === 2 ? 2 : 1, // gf.b.q: 2 repeats for English dictation, 1 otherwise.
    intervalSeconds: mode === 5 ? 2 : 4, // gf.b.o: 2 seconds for free listening, 4 otherwise.
    playbackSpeed: 1,
    content: defaultContent(mode),
    wordShield: false,
    exampleShield: false,
    timerMinutes: 0,
    sceneIndex: 0,
  });
  const readSettingsStore = () => {
    try {
      const value = globalThis.localStorage?.getItem(SETTINGS_STORAGE_KEY);
      return value ? JSON.parse(value) : {};
    } catch {
      return {};
    }
  };
  const settingsStore = readSettingsStore();
  const modeSettings = (mode) => {
    const current = settingsStore[String(mode)] || {};
    const defaults = defaultSettings(mode);
    return {
      ...defaults,
      ...current,
      content: Array.isArray(current.content) && current.content.length === 4 ? current.content.map(Boolean) : defaults.content,
    };
  };
  const writeSettingsStore = () => {
    try { globalThis.localStorage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsStore)); } catch {}
  };

  let selectedModeIndex = 1;
  let selectedMode = 6;
  let selectedScope = 0;
  let scopeCounts = {};
  let currentBook = null;
  let syncPayload = null;
  let words = [];
  let scopeIds = [];
  let detailCursor = 0;
  let index = 0;
  let playing = false;
  let sequence = [];
  let segmentIndex = -1;
  let currentAudio = null;
  let primaryAudio = null;
  let backgroundAudio = null;
  let voiceAnimation = null;
  let sequenceTimer = 0;
  let sleepTimer = 0;
  let resumeAt = 0;
  let repeatCount = 1;
  let playbackSpeed = 1;
  let intervalSeconds = 4;
  let sceneIndex = 0;
  let wordShield = false;
  let exampleShield = false;
  let timerMinutes = 0;
  let requestSerial = 0;
  let toastTimer = 0;
  let scopeDialog = null;
  let freeToggles = { word: true, spell: true, sense: true, example: true };
  let filmToggles = { word: true, spell: false, sense: false, example: true };

  const setTimer = (fn, delay) => window.setTimeout(fn, delay);
  const clearTimer = () => { if (sequenceTimer) window.clearTimeout(sequenceTimer); sequenceTimer = 0; };

  function showToast(message) {
    window.clearTimeout(toastTimer);
    refs.toast.textContent = message;
    refs.toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => refs.toast.classList.remove('is-visible'), 1800);
  }

  function activeScopeLabel() {
    const scope = [...BOOK_SCOPES, ...FAVORITE_SCOPES].find((item) => item.id === selectedScope);
    return scope?.label || '今日新词';
  }

  function updatePill() {
    if (refs.pillScope) refs.pillScope.textContent = activeScopeLabel();
  }

  function renderCards() {
    refs.cards.innerHTML = MODES.map((mode, i) => `<button class="mode-card${i === selectedModeIndex ? ' is-selected' : ''}" data-mode="${mode.type}" data-index="${i}">
      <img class="mode-card-bg" data-android-id="com.shanbay.sentence:id/iv_bg" src="${mode.image}" alt="">
      <span class="card-copy"><strong data-android-id="com.shanbay.sentence:id/tv_title">${mode.title}</strong><small data-android-id="com.shanbay.sentence:id/tv_desc">${mode.desc}</small></span>
      <span class="card-play" data-android-id="com.shanbay.sentence:id/iv_enter"><img src="/apk-resources/res/drawable-h5/biz_words_walkman_play_icon.svg" alt=""></span>
    </button>`).join('');
    refs.cards.querySelectorAll('.mode-card').forEach((button) => button.addEventListener('click', () => {
      selectedModeIndex = Number(button.dataset.index);
      selectedMode = Number(button.dataset.mode);
      setModeDefaults(selectedMode);
      renderCards();
      void startPlayback(selectedMode);
    }));
    window.requestAnimationFrame(() => {
      const card = refs.cards.children[selectedModeIndex];
      if (card) refs.cards.scrollLeft = card.offsetLeft - (refs.cards.clientWidth - card.offsetWidth) / 2;
    });
    document.querySelectorAll('.mode-dots [data-android-id^="com.shanbay.sentence:id/v_indicator_"]').forEach((dot, i) => dot.classList.toggle('is-active', i === selectedModeIndex));
  }

  function renderWaveform() {
    // Near: NiceAiWalkManPage.C / lav_voice. The native view uses this exact Lottie file.
    refs.wave.innerHTML = '';
    refs.wave.classList.add('is-lottie');
    const lottie = globalThis.window.lottie;
    if (!lottie?.loadAnimation) return;
    voiceAnimation = lottie.loadAnimation({
      container: refs.wave,
      renderer: 'svg',
      loop: true,
      autoplay: false,
      path: VOICE_ANIMATION,
    });
  }

  function setModeDefaults(mode) {
    // Near: gf.a.g() -> gf.b defaults and persisted values are loaded per listen mode.
    const settings = modeSettings(mode);
    repeatCount = settings.repeatCount;
    intervalSeconds = settings.intervalSeconds;
    playbackSpeed = settings.playbackSpeed;
    sceneIndex = settings.sceneIndex;
    wordShield = Boolean(settings.wordShield);
    exampleShield = Boolean(settings.exampleShield);
    timerMinutes = settings.timerMinutes;
    const values = settings.content;
    freeToggles = Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, Boolean(values[i])]));
    filmToggles = mode === 7
      ? Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, Boolean(values[i])]))
      : { ...filmToggles };
    applyScene();
    ensureSettingDialog();
    syncSettingButtons();
    startSleepTimer();
  }

  function persistModeSettings() {
    const values = selectedMode === 7 ? filmToggles : freeToggles;
    settingsStore[String(selectedMode)] = {
      repeatCount,
      intervalSeconds,
      playbackSpeed,
      content: CONTENT_KEYS.map((key) => Boolean(values[key])),
      wordShield,
      exampleShield,
      timerMinutes,
      sceneIndex,
    };
    writeSettingsStore();
  }

  function firstString(...values) {
    for (const value of values) {
      if (Array.isArray(value)) {
        const found = value.find(Boolean);
        if (found) return found;
      } else if (value) {
        return value;
      }
    }
    return '';
  }

  function byVocabularyId(objects, id) {
    return (objects || []).find((item) => [item?.vocab_id, item?.vocabulary_id, item?.id].filter(Boolean).includes(id)) || null;
  }

  function stripMarkup(value) {
    return String(value || '').replace(/<\/?vocab>/g, '').replace(/<[^>]+>/g, '').trim();
  }

  function chooseWordAudio(vocab) {
    const sound = vocab?.sound || {};
    return firstString(sound.audio_us_urls, sound.audio_uk_urls, sound.audio_us_url, sound.audio_uk_url);
  }

  function chooseSenseData(senses) {
    return (senses || []).map((sense) => ({
      pos: sense.pos || '',
      definition: sense.definition_cn || '',
      audio: sense?.sound?.audio_def_cn_url || '',
      extExampleIds: sense.extExampleIds || sense.ext_example_ids || [],
    }));
  }

  function groupSensesByPos(senses) {
    // Near: ListenLearningDataFetcher.r.l. Native code first inserts senses with
    // extExampleIds, then inserts the full sense list into the same linked map.
    const extFirst = senses.filter((sense) => Array.isArray(sense.extExampleIds) && sense.extExampleIds.length > 0);
    const grouped = new Map();
    for (const sense of [...extFirst, ...senses]) {
      const pos = sense.pos || '';
      if (!grouped.has(pos)) grouped.set(pos, []);
      grouped.get(pos).push(sense);
    }
    return [...grouped.entries()].map(([pos, values]) => ({ pos, senses: values }));
  }

  function exampleAudio(example) {
    return firstString(
      example?.audio_us_urls,
      example?.audio_uk_urls,
      example?.audios?.us?.url,
      example?.audios?.uk?.url,
    );
  }

  function buildItemIds(payload) {
    return (payload?.objects || payload?.data?.objects || []).map((item) => item.vocabulary_id || item.vocab_with_senses?.vocabulary_id || item.vocab_with_senses?.id || item.id).filter(Boolean);
  }

  async function loadPagedItems(path, query = {}) {
    const output = [];
    let page = 1;
    let total = Infinity;
    while (output.length < total && page <= 20) {
      const search = new URLSearchParams({ page: String(page), ipp: '500', ...query });
      const payload = await ShanbayApi.get(`${path}?${search.toString()}`);
      const objects = payload?.objects || payload?.data?.objects || [];
      total = Number(payload?.total ?? payload?.data?.total ?? objects.length ?? 0);
      output.push(...objects);
      if (!objects.length || objects.length < 500) break;
      page += 1;
    }
    return output;
  }

  async function loadIdsForScope(scope) {
    const current = currentBook || await ShanbayApi.get('/wordsapp/user_material_books/current');
    currentBook = current;
    const bookId = current.materialbook_id || current.materialbook?.id;
    if (!bookId) throw new Error('当前没有在学的单词书');
    if (!syncPayload) syncPayload = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/sync`);
    if (scope.type === 'new') return [...(syncPayload.a_not_finished_items || [])].map((item) => item.item_id).filter(Boolean);
    if (scope.type === 'review') return [...(syncPayload.c_not_finished_items || [])].map((item) => item.item_id).filter(Boolean);
    if (scope.type === 'all') return buildItemIds({ objects: await loadPagedItems(`/wordsapp/material_books/${encodeURIComponent(bookId)}/item_list`) });
    if (scope.type === 'unlearned') return buildItemIds({ objects: await loadPagedItems(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/words/unlearned_items`) });
    if (scope.type === 'learned') return buildItemIds({ objects: await loadPagedItems(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/words/learning_items`) });
    if (scope.type === 'simple') return [];
    const endpoint = {
      favorite_today: 'today_learning_items',
      favorite_learning: 'learning_items',
      favorite_unlearned: 'unlearned_items',
      favorite_simple: 'simple_learned_items',
    }[scope.type];
    return buildItemIds({ objects: await loadPagedItems(`/wordscollection/learning/words/${endpoint}`) });
  }

  async function loadDetails(ids, serial) {
    const current = currentBook || {};
    const dictionaryId = current.materialbook?.dictionary_id || 'eeyvu';
    const result = [];
    for (let offset = 0; offset < ids.length; offset += 40) {
      if (serial !== requestSerial) return [];
      const batch = ids.slice(offset, offset + 40);
      const joined = batch.join(',');
      const [sensePayload, aiPayload, extExamplePayload, examplePayload, filmPayload] = await Promise.all([
        ShanbayApi.get(`/wordsapp/vocab/vocab_senses?dict_id=${encodeURIComponent(dictionaryId)}&vocab_ids=${encodeURIComponent(joined)}&use_cdn=redirect`),
        ShanbayApi.get(`/abc/words/vocabularies?use_cdn=redirect&vocabulary_ids=${encodeURIComponent(joined)}&aggs=ai_explanation`),
        ShanbayApi.get(`/wordsapp/vocab/ext_examples?dict_id=${encodeURIComponent(dictionaryId)}&with_ext_example_count_desc=true&with_highlights=true&vocab_ids=${encodeURIComponent(joined)}&use_cdn=redirect`).catch(() => ({ objects: [] })),
        ShanbayApi.get(`/wordsapp/vocab/vocab_examples?dict_id=${encodeURIComponent(dictionaryId)}&vocab_ids=${encodeURIComponent(joined)}&use_cdn=redirect`).catch(() => ({ objects: [] })),
        ShanbayApi.get(`/wordsapp/vocab/film_examples?vocab_ids=${encodeURIComponent(joined)}`).catch(() => ({ objects: [] })),
      ]);
      const senses = sensePayload?.objects || [];
      const ai = aiPayload?.objects || [];
      const extExamples = extExamplePayload?.objects || [];
      const examples = examplePayload?.objects || [];
      const films = filmPayload?.objects || [];
      for (const id of batch) {
        const vocab = byVocabularyId(senses, id) || {};
        const aiEntry = byVocabularyId(ai, id) || {};
        const extExample = byVocabularyId(extExamples, id) || {};
        const example = byVocabularyId(examples, id) || {};
        const film = byVocabularyId(films, id) || {};
        const useExtExample = Boolean(current.materialbook?.use_ext_example ?? current.use_ext_example);
        const nativeExtExample = useExtExample ? (extExample.examples || [])[0] : null;
        const firstExample = nativeExtExample || (example.examples || [])[0] || {};
        const firstFilm = (film.film_examples || [])[0] || {};
        const sensesData = chooseSenseData(vocab.senses);
        const groupedSenses = groupSensesByPos(sensesData);
        const ipa = vocab.sound?.ipa_us || vocab.sound?.ipa_uk || aiEntry.sound?.ipa_us || aiEntry.sound?.ipa_uk || '';
        result.push({
          id,
          word: vocab.word || id,
          ipa,
          senseText: sensesData.map((item) => `${item.pos}${item.definition}`).filter(Boolean).join('\uff1b'),
          senses: sensesData,
          firstSenseText: groupedSenses[0] ? `${groupedSenses[0].pos}${groupedSenses[0].senses.map((sense) => sense.definition).join('\uff1b')}` : '',
          secondSenseText: groupedSenses[1] ? `${groupedSenses[1].pos}${groupedSenses[1].senses.map((sense) => sense.definition).join('\uff1b')}` : '',
          wordAudio: chooseWordAudio(vocab) || chooseWordAudio(aiEntry),
          firstSenseAudio: sensesData[0]?.audio || '',
          secondSenseAudio: sensesData[1]?.audio || '',
          firstSenseAudioList: (groupedSenses[0]?.senses || []).map((sense) => sense.audio).filter(Boolean),
          secondSenseAudioList: (groupedSenses[1]?.senses || []).map((sense) => sense.audio).filter(Boolean),
          ai: aiEntry.ai_explanation ? { content: aiEntry.ai_explanation.content || '', audio: aiEntry.ai_explanation.audio_url || '' } : null,
          example: firstExample ? {
            contentEn: stripMarkup(firstExample.content_en || firstExample.contentEn || ''),
            contentCn: stripMarkup(firstExample.content_cn || firstExample.contentCn || ''),
            source: firstExample.source_name || firstExample.sourceName || '',
            audio: exampleAudio(firstExample),
          } : null,
          film: firstFilm ? {
            contentEn: stripMarkup(firstFilm.content_en || firstFilm.contentEn || ''),
            contentCn: stripMarkup(firstFilm.content_cn || firstFilm.contentCn || ''),
            source: firstFilm.source || '',
            audio: firstString(firstFilm.audio_us_url, firstFilm.audio_uk_url),
          } : null,
        });
      }
    }
    return result;
  }

  async function loadScope(scopeId) {
    const serial = ++requestSerial;
    const scope = [...BOOK_SCOPES, ...FAVORITE_SCOPES].find((item) => item.id === scopeId) || BOOK_SCOPES[0];
    selectedScope = scope.id;
    scopeIds = [];
    detailCursor = 0;
    updatePill();
    refs.start.disabled = true;
    ShanbayApi.markSource('loading');
    try {
      const ids = await loadIdsForScope(scope);
      if (serial !== requestSerial) return;
      scopeCounts[scope.id] = ids.length;
      if (!ids.length) {
        words = [];
        refs.start.disabled = true;
        ShanbayApi.markSource('empty');
        void 0;
        return;
      }
      scopeIds = ids;
      const initialIds = ids.slice(0, 200);
      detailCursor = initialIds.length;
      words = await loadDetails(initialIds, serial);
      if (serial !== requestSerial) return;
      refs.start.disabled = !words.length;
      ShanbayApi.markSource('api');
      if (!words.length) void 0;
    } catch (error) {
      if (serial !== requestSerial) return;
      words = [];
      refs.start.disabled = true;
      ShanbayApi.markSource('unavailable', { reason: error.message });
      void 0;
    }
  }

  function ensureScopeDialog() {
    if (scopeDialog) return scopeDialog;
    scopeDialog = document.createElement('section');
    scopeDialog.className = 'walkman-scope-dialog';
    scopeDialog.hidden = true;
    scopeDialog.innerHTML = `<button class="scope-backdrop" type="button" aria-label="关闭"></button><div class="scope-sheet" role="dialog" aria-label="选择听词范围">
      <h2>选择听词范围</h2>
      <div class="scope-groups"><section><h3>单词书</h3>${BOOK_SCOPES.map((scope) => `<button class="scope-item" type="button" data-scope="${scope.id}"><span>${scope.label}</span><b data-scope-count="${scope.id}"></b></button>`).join('')}</section>
      <section><h3>生词本</h3>${FAVORITE_SCOPES.map((scope) => `<button class="scope-item" type="button" data-scope="${scope.id}"><span>${scope.label}</span><b data-scope-count="${scope.id}"></b></button>`).join('')}</section></div>
    </div>`;
    document.querySelector('.walkman-app').append(scopeDialog);
    scopeDialog.querySelector('.scope-backdrop').addEventListener('click', closeScopeDialog);
    scopeDialog.querySelectorAll('[data-scope]').forEach((button) => button.addEventListener('click', () => {
      closeScopeDialog();
      void loadScope(Number(button.dataset.scope));
    }));
    return scopeDialog;
  }

  function openScopeDialog() {
    const dialog = ensureScopeDialog();
    dialog.querySelectorAll('[data-scope]').forEach((button) => {
      const scopeId = Number(button.dataset.scope);
      button.classList.toggle('is-selected', scopeId === selectedScope);
      const count = button.querySelector('[data-scope-count]');
      if (count) count.textContent = scopeCounts[scopeId] == null ? '' : String(scopeCounts[scopeId]);
    });
    dialog.hidden = false;
  }

  function closeScopeDialog() {
    if (scopeDialog) scopeDialog.hidden = true;
  }

  function ensureSettingDialog() {
    if (!refs.settingDialog) return;
    if (refs.settingDialog.dataset.ready === '1') return;
    refs.settingDialog.dataset.ready = '1';
    refs.settingDialog.innerHTML = `<span data-android-id="com.shanbay.sentence:id/settingBlurView"></span>
      <div class="setting-sheet" data-android-id="com.shanbay.sentence:id/settingDialogView">
        <h2 class="setting-title" data-android-id="com.shanbay.sentence:id/tv_title">\u64ad\u653e\u8bbe\u7f6e</h2>
        <div class="setting-row setting-row--content" data-setting="content">
          <span>\u64ad\u653e\u5185\u5bb9</span>
          <div class="setting-options setting-options--content">
            <button type="button" data-content="word"><img alt=""><span>\u5355\u8bcd</span></button>
            <button type="button" data-content="spell"><img alt=""><span>\u62fc\u5199</span></button>
            <button type="button" data-content="sense"><img alt=""><span>\u4e2d\u6587\u91ca\u4e49</span></button>
            <button type="button" data-content="example"><img alt=""><span>\u4f8b\u53e5</span></button>
          </div>
        </div>
        <div class="setting-row" data-setting="repeat">
          <span>\u64ad\u653e\u6b21\u6570</span>
          <div class="setting-options"><button type="button" data-value="1">1\u6b21</button><button type="button" data-value="2">2\u6b21</button><button type="button" data-value="3">3\u6b21</button></div>
        </div>
        <div class="setting-row" data-setting="interval">
          <span>\u4e0b\u4e00\u4e2a\u5355\u8bcd\u95f4\u9694\u65f6\u957f</span>
          <div class="setting-options"><button type="button" data-value="2">2\u79d2</button><button type="button" data-value="4">4\u79d2</button><button type="button" data-value="8">8\u79d2</button><button type="button" data-value="-1">\u4e0d\u81ea\u52a8\u64ad\u653e</button></div>
        </div>
        <div class="setting-row" data-setting="speed">
          <span>\u500d\u901f</span>
          <div class="setting-options"><button type="button" data-value="0.7">0.7</button><button type="button" data-value="1">1</button><button type="button" data-value="1.25">1.25</button><button type="button" data-value="1.5">1.5</button></div>
        </div>
        <div class="setting-row" data-setting="timer">
          <span>\u5b9a\u65f6\u5173\u95ed</span>
          <div class="setting-options"><button type="button" data-value="0">\u5173</button><button type="button" data-value="15">15</button><button type="button" data-value="30">30</button><button type="button" data-value="45">45</button><button type="button" data-value="60">60</button></div>
        </div>
        <div class="setting-row" data-setting="wordShield">
          <span>\u5355\u8bcd</span>
          <div class="setting-options"><button type="button" data-value="hide">\u9690\u85cf</button><button type="button" data-value="show">\u663e\u793a</button></div>
        </div>
        <div class="setting-row" data-setting="exampleShield">
          <span>\u91ca\u4e49</span>
          <div class="setting-options"><button type="button" data-value="hide">\u9690\u85cf</button><button type="button" data-value="show">\u663e\u793a</button></div>
        </div>
      </div>`;
    refs.settingDialog.querySelectorAll('[data-setting]').forEach((row) => {
      if (row.dataset.bound) return;
      row.dataset.bound = '1';
      row.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const setting = row.dataset.setting;
        if (setting === 'content') {
          const key = button.dataset.content;
          const toggles = selectedMode === 7 ? filmToggles : freeToggles;
          const activeCount = CONTENT_KEYS.filter((name) => toggles[name]).length;
          if (toggles[key] && activeCount === 1) {
            showToast('\u8bf7\u81f3\u5c11\u9009\u4e2d\u4e00\u4e2a\u64ad\u653e\u5185\u5bb9');
            return;
          }
          toggles[key] = !toggles[key];
        } else if (setting === 'repeat') {
          repeatCount = Number(button.dataset.value) || 1;
        } else if (setting === 'interval') {
          intervalSeconds = Number(button.dataset.value);
          if (intervalSeconds < 0) clearTimer();
        } else if (setting === 'speed') {
          playbackSpeed = Number(button.dataset.value) || 1;
          if (currentAudio) currentAudio.playbackRate = playbackSpeed;
        } else if (setting === 'timer') {
          timerMinutes = Number(button.dataset.value) || 0;
          startSleepTimer();
        } else if (setting === 'wordShield') {
          wordShield = button.dataset.value === 'hide';
          renderVisibility();
        } else if (setting === 'exampleShield') {
          exampleShield = button.dataset.value === 'hide';
          renderVisibility();
        }
        persistModeSettings();
        syncSettingButtons();
        if (setting === 'content' && playing) {
          renderTrack();
          playSequence();
        }
      });
    });
    startSleepTimer();
  }

  function startSleepTimer() {
    if (sleepTimer) window.clearTimeout(sleepTimer);
    sleepTimer = 0;
    if (!timerMinutes) return;
    sleepTimer = window.setTimeout(() => {
      playing = false;
      stopAudio();
      stopBackground();
      refs.playIcon.src = STOPPING_ICON;
    }, timerMinutes * 60 * 1000);
  }

  function syncSettingButtons() {
    if (!refs.settingDialog) return;
    const contentRow = refs.settingDialog.querySelector('[data-setting="content"]');
    const repeatRow = refs.settingDialog.querySelector('[data-setting="repeat"]');
    const intervalRow = refs.settingDialog.querySelector('[data-setting="interval"]');
    const speedRow = refs.settingDialog.querySelector('[data-setting="speed"]');
    const timerRow = refs.settingDialog.querySelector('[data-setting="timer"]');
    const wordShieldRow = refs.settingDialog.querySelector('[data-setting="wordShield"]');
    const exampleShieldRow = refs.settingDialog.querySelector('[data-setting="exampleShield"]');
    contentRow.hidden = selectedMode !== 5 && selectedMode !== 7;
    repeatRow.hidden = selectedMode === 6; // NiceAiWalkManPage.b -> WalkmanNiceMoreDialogView.n()
    timerRow.hidden = selectedMode !== 6 && selectedMode !== 5 && selectedMode !== 7;
    wordShieldRow.hidden = selectedMode === 6;
    exampleShieldRow.hidden = selectedMode === 6;
    const toggles = selectedMode === 7 ? filmToggles : freeToggles;
    contentRow.querySelectorAll('[data-content]').forEach((button) => {
      const selected = Boolean(toggles[button.dataset.content]);
      button.classList.toggle('is-selected', selected);
      const icon = button.querySelector('img');
      if (icon) icon.src = selected ? CONTENT_SELECTED_ICON : CONTENT_UNSELECTED_ICON;
    });
    repeatRow.querySelectorAll('button').forEach((button) => button.classList.toggle('is-selected', Number(button.dataset.value) === repeatCount));
    intervalRow.querySelectorAll('button').forEach((button) => button.classList.toggle('is-selected', Number(button.dataset.value) === intervalSeconds));
    speedRow.querySelectorAll('button').forEach((button) => button.classList.toggle('is-selected', Number(button.dataset.value) === playbackSpeed));
    timerRow.querySelectorAll('button').forEach((button) => button.classList.toggle('is-selected', Number(button.dataset.value) === timerMinutes));
    wordShieldRow.querySelectorAll('button').forEach((button) => button.classList.toggle('is-selected', (button.dataset.value === 'hide') === wordShield));
    exampleShieldRow.querySelectorAll('button').forEach((button) => button.classList.toggle('is-selected', (button.dataset.value === 'hide') === exampleShield));
  }

  function renderVisibility() {
    const item = currentItem();
    const wordVisible = selectedMode !== 2 && selectedMode !== 3 && !wordShield;
    const aiMissing = selectedMode === 6 && !item?.ai;
    refs.word.classList.toggle('is-hidden', !wordVisible);
    refs.ipa.classList.toggle('is-hidden', !wordVisible);
    refs.aiBox.classList.toggle('is-hidden', exampleShield);
    refs.aiBox.hidden = selectedMode === 2 || aiMissing;
    if (refs.noAi) refs.noAi.hidden = !aiMissing;
    if (exampleShield) setAiExpanded(false);
  }

  function currentItem() {
    return words[index] || null;
  }

  function showWord(show) {
    refs.word.classList.toggle('is-hidden', !show);
    refs.ipa.classList.toggle('is-hidden', !show);
  }

  function setAiExpanded(expanded) {
    if (!refs.aiPanel || !refs.aiBox) return;
    refs.aiPanel.hidden = !expanded;
    refs.aiBox.setAttribute('aria-expanded', String(expanded));
    const expand = refs.aiBox.querySelector('.ai-expand');
    if (expand) expand.style.transform = expanded ? 'rotate(180deg)' : '';
  }

  function showAi() {
    const item = currentItem();
    if (!item) return;
    // Near: NiceAiWalkManPage.D. tv_more stays the fixed AI status label;
    // tv_content receives the explanation, while nsv_content is expanded only by ll_ai_tips.
    refs.ai.textContent = item.ai ? 'AI\u8bb2\u89e3\u4e2d...' : '该词暂不支持AI讲解';
    refs.aiContent.textContent = item.ai?.content || item.senseText;
  }

  function showFilm() {
    const item = currentItem();
    if (!item) return;
    const content = [item.film?.contentEn, item.film?.contentCn].filter(Boolean).join('\n');
    refs.ai.textContent = content || item.senseText;
    refs.aiContent.textContent = content || item.senseText;
    setAiExpanded(true);
    if (item.film?.source && refs.sceneLabel) {
      refs.sceneLabel.textContent = item.film.source;
      refs.sceneLabel.style.display = 'block';
    }
  }

  function showExample() {
    const item = currentItem();
    if (!item) return;
    const content = [item.example?.contentEn, item.example?.contentCn].filter(Boolean).join('\n');
    refs.ai.textContent = content || item.senseText;
    refs.aiContent.textContent = content || item.senseText;
    setAiExpanded(true);
    if (item.example?.source && refs.sceneLabel) {
      refs.sceneLabel.textContent = item.example.source;
      refs.sceneLabel.style.display = 'block';
    }
  }

  function showSense(text) {
    const item = currentItem();
    if (!item) return;
    const content = text || item.senseText || '\u6682\u65e0\u91ca\u4e49';
    refs.ai.textContent = content;
    refs.aiContent.textContent = content;
    setAiExpanded(true);
  }

  function renderTrack() {
    const item = currentItem();
    if (!item) return;
    refs.track.textContent = `${index + 1}/${scopeIds.length || words.length}`;
    refs.word.textContent = item.word;
    refs.ipa.textContent = item.ipa ? `/${item.ipa}/` : '';
    refs.ai.textContent = item.senseText || '\u6682\u65e0\u91ca\u4e49';
    refs.aiContent.textContent = item.senseText || '\u6682\u65e0\u91ca\u4e49';
    setAiExpanded(false);
    refs.playIcon.src = playing ? PLAYING_ICON : STOPPING_ICON;
    refs.player.dataset.mode = String(selectedMode);
    refs.player.classList.toggle('is-dictation', selectedMode === 2 || selectedMode === 3);
    refs.player.classList.toggle('is-sleep', selectedMode === 4);
    showWord(selectedMode !== 2 && selectedMode !== 3);
    if (refs.sceneLabel) refs.sceneLabel.style.display = 'none';
    applyScene();
    if (selectedMode === 6) {
      refs.ai.textContent = item.ai ? 'AI\u8bb2\u89e3\u4e2d...' : '该词暂不支持AI讲解';
      refs.aiContent.textContent = item.ai?.content || item.senseText;
    } else if (selectedMode === 7) {
      refs.ai.textContent = '原声例句';
      refs.aiContent.textContent = [item.film?.contentEn, item.film?.contentCn].filter(Boolean).join('\n') || item.senseText;
    } else if (selectedMode === 3) {
      refs.ai.textContent = item.firstSenseText || item.senseText || '\u6682\u65e0\u91ca\u4e49';
      refs.aiContent.textContent = refs.ai.textContent;
    }
    renderVisibility();
  }

  function pushAudio(list, url, action, interval = 0) {
    if (url) list.push({ kind: 'audio', url, action, interval });
  }

  function pushSpell(list, text, action, interval = 1) {
    if (text) list.push({ kind: 'spell', text, action, interval });
  }

  function appendSenseAudios(list, item) {
    if (item.firstSenseAudioList?.length) {
      for (const url of item.firstSenseAudioList) pushAudio(list, url, () => showSense(item.firstSenseText), 0);
    } else {
      pushAudio(list, item.firstSenseAudio, () => showSense(item.firstSenseText), 1);
    }
    if (item.secondSenseAudioList?.length) {
      for (const url of item.secondSenseAudioList) pushAudio(list, url, () => showSense(item.secondSenseText), 0);
    } else {
      pushAudio(list, item.secondSenseAudio, () => showSense(item.secondSenseText), 1);
    }
  }

  function buildSequence(item) {
    // Near: pf.a.f + jf.a..jf.f. Keep the native strategy split and PlayItem
    // interval values; 0/2 on the first audio is the native per-word boundary.
    const result = [];
    if (selectedMode === 6) {
      pushAudio(result, AI_TIP_AUDIO, () => showWord(!wordShield), 0);
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        pushAudio(result, item.wordAudio, () => showWord(!wordShield), repeat === 0 ? 0 : 2);
        pushSpell(result, item.word, null, 1);
        pushAudio(result, item.wordAudio, () => showWord(!wordShield), 1);
        pushAudio(result, item.ai?.audio, showAi, 1);
      }
      return result;
    }
    if (selectedMode === 7) {
      const toggles = filmToggles;
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        if (toggles.word) pushAudio(result, item.wordAudio, () => showWord(!wordShield), repeat === 0 ? 0 : 2);
        if (toggles.spell) pushSpell(result, item.word, null, 1);
        if (toggles.sense) appendSenseAudios(result, item);
        if (toggles.example) pushAudio(result, item.film?.audio, showFilm, 1);
      }
      return result;
    }
    if (selectedMode === 3) {
      // Near: jf.b() is selected by pf.a.f() when WalkmanParams.a == 3.
      // Chinese dictation plays the first and second Chinese sense audio, never the word audio.
      for (let repeat = 0; repeat < repeatCount; repeat += 1) appendSenseAudios(result, item);
      return result;
    }
    if (selectedMode === 2) {
      // Near: jf.d() plays only the English word audio for English dictation.
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        pushAudio(result, item.wordAudio, () => showWord(false), repeat === 0 ? 0 : 2);
      }
      return result;
    }
    if (selectedMode === 4) {
      // Near: jf.f().
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        pushAudio(result, item.wordAudio, () => showWord(!wordShield), repeat === 0 ? 0 : 2);
        pushSpell(result, item.word, null, 1);
        appendSenseAudios(result, item);
      }
      return result;
    }
    // Near: jf.c(), shared by free listening (5) and film examples (7).
    const toggles = freeToggles;
    for (let repeat = 0; repeat < repeatCount; repeat += 1) {
      if (toggles.word) pushAudio(result, item.wordAudio, () => showWord(!wordShield), repeat === 0 ? 0 : 2);
      if (toggles.spell) pushSpell(result, item.word, null, 1);
      if (toggles.sense) appendSenseAudios(result, item);
      if (toggles.example) pushAudio(result, item.example?.audio, showExample, 1);
    }
    return result;
  }

  function alphabetAudioUrl(character) {
    if (!/[a-z]/i.test(character)) return '';
    // Near: rf.a.b + assets/alphabet_audios. US is the app default audio type.
    return `/apk-resources/assets/alphabet_audios/US/${character.toLowerCase()}.aac`;
  }

  function ensurePrimaryAudio() {
    if (!primaryAudio) {
      primaryAudio = new globalThis.Audio();
      primaryAudio.preload = 'auto';
      primaryAudio.playsInline = true;
      primaryAudio.setAttribute('playsinline', '');
      primaryAudio.setAttribute('webkit-playsinline', '');
    }
    return primaryAudio;
  }

  function clearAudioHandlers(audio) {
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    audio.onpause = null;
    audio.onplay = null;
  }

  function pauseAudio() {
    clearTimer();
    currentAudio?.pause();
    voiceAnimation?.pause();
  }

  function stopAudio() {
    clearTimer();
    if (currentAudio) {
      clearAudioHandlers(currentAudio);
      currentAudio.pause();
      currentAudio = null;
    }
    voiceAnimation?.pause();
    resumeAt = 0;
  }

  function stopBackground() {
    if (!backgroundAudio) return;
    backgroundAudio.pause();
    backgroundAudio = null;
  }

  function startBackground() {
    stopBackground();
    if (selectedMode !== 4) return;
    const scene = SCENES[sceneIndex] || SCENES[0];
    backgroundAudio = new globalThis.Audio(scene.audio);
    backgroundAudio.loop = true;
    backgroundAudio.volume = 0.28;
    backgroundAudio.play().catch(() => {});
  }

  async function extendWords() {
    if (detailCursor >= scopeIds.length) return false;
    const serial = requestSerial;
    const nextIds = scopeIds.slice(detailCursor, detailCursor + 200);
    detailCursor += nextIds.length;
    const nextWords = await loadDetails(nextIds, serial);
    if (serial !== requestSerial) return false;
    words.push(...nextWords);
    return nextWords.length > 0;
  }

  function playSpellUrls(urls, position, interval) {
    if (!playing) return;
    if (position >= urls.length) {
      sequenceTimer = window.setTimeout(advanceSequence, Math.max(0, interval * 1000));
      return;
    }
    const audio = ensurePrimaryAudio();
    clearAudioHandlers(audio);
    audio.pause();
    audio.src = urls[position];
    audio.playbackRate = playbackSpeed;
    currentAudio = audio;
    voiceAnimation?.play();
    audio.onended = () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      playSpellUrls(urls, position + 1, interval);
    };
    const skip = () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      playSpellUrls(urls, position + 1, interval);
    };
    audio.onerror = skip;
    audio.load();
    audio.play().catch(skip);
  }

  function advanceSequence() {
    if (!playing) return;
    segmentIndex += 1;
    if (segmentIndex >= sequence.length) {
      segmentIndex = -1;
      clearTimer();
      if (intervalSeconds < 0) {
        playing = false;
        refs.playIcon.src = STOPPING_ICON;
        voiceAnimation?.pause();
        return;
      }
      sequenceTimer = window.setTimeout(async () => {
        if (!playing) return;
        index += 1;
        if (index >= words.length) {
          if (detailCursor < scopeIds.length) await extendWords();
          if (index >= words.length) index = 0;
        }
        renderTrack();
        playSequence();
      }, Math.max(0, intervalSeconds * 1000));
      return;
    }
    const segment = sequence[segmentIndex];
    try { segment.action?.(); } catch {}
    if (segment.kind === 'spell') {
      const urls = [...String(segment.text || '')].map(alphabetAudioUrl).filter(Boolean);
      if (!urls.length) {
        sequenceTimer = window.setTimeout(advanceSequence, Math.max(250, Number(segment.interval || 0) * 1000));
        return;
      }
      playSpellUrls(urls, 0, Math.max(0, Number(segment.interval || 0)));
      return;
    }
    if (!segment.url) {
      sequenceTimer = window.setTimeout(advanceSequence, Math.max(250, Number(segment.interval || 0) * 1000));
      return;
    }
    const audio = ensurePrimaryAudio();
    clearAudioHandlers(audio);
    audio.pause();
    audio.src = segment.url;
    audio.playbackRate = playbackSpeed;
    currentAudio = audio;
    voiceAnimation?.play();
    audio.onended = () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      clearTimer();
      sequenceTimer = window.setTimeout(advanceSequence, Math.max(0, Number(segment.interval || 0) * 1000));
    };
    audio.onerror = () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      advanceSequence();
    };
    audio.load();
    audio.play().catch(() => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      advanceSequence();
    });
  }

  function playSequence() {
    stopAudio();
    sequence = buildSequence(currentItem() || {});
    segmentIndex = -1;
    advanceSequence();
  }

  function startPlayback(mode) {
    if (!words.length) {
      void 0;
      return;
    }
    selectedMode = mode;
    setModeDefaults(mode);
    refs.entry.hidden = true;
    refs.player.hidden = false;
    index = 0;
    playing = true;
    startBackground();
    renderTrack();
    playSequence();
  }

  function togglePlayback() {
    if (!words.length) return void 0;
    if (playing) {
      playing = false;
      resumeAt = currentAudio?.currentTime || 0;
      pauseAudio();
      backgroundAudio?.pause();
      refs.playIcon.src = STOPPING_ICON;
      return;
    }
    playing = true;
    refs.playIcon.src = PLAYING_ICON;
    backgroundAudio?.play().catch(() => {});
    if (currentAudio) {
      currentAudio.play().catch((error) => {
        currentAudio = null;
        playing = false;
        refs.playIcon.src = STOPPING_ICON;
      });
      voiceAnimation?.play();
      return;
    }
    playSequence();
  }

  async function changeTrack(delta) {
    if (!words.length) return;
    const wasPlaying = playing;
    playing = false;
    stopAudio();
    stopBackground();
    if (delta > 0 && index + 1 >= words.length && detailCursor < scopeIds.length) await extendWords();
    index = (index + delta + words.length) % words.length;
    playing = wasPlaying;
    renderTrack();
    if (playing) {
      startBackground();
      playSequence();
    }
  }

  function applyScene() {
    const scene = SCENES[sceneIndex] || SCENES[0];
    if (refs.player) refs.player.style.backgroundImage = `url("${scene.image}")`;
  }

  function setScene(nextScene) {
    sceneIndex = Math.max(0, Math.min(SCENES.length - 1, Number(nextScene) || 0));
    applyScene();
    persistModeSettings();
    if (playing) {
      if (selectedMode === 4) startBackground();
      else stopBackground();
    }
  }

  function resetPlayer() {
    playing = false;
    if (sleepTimer) window.clearTimeout(sleepTimer);
    sleepTimer = 0;
    stopAudio();
    stopBackground();
    index = 0;
    segmentIndex = -1;
    refs.player.hidden = true;
    refs.entry.hidden = false;
    refs.sceneDialog.hidden = true;
    refs.settingDialog.hidden = true;
    setAiExpanded(false);
    refs.start.disabled = !words.length;
    refs.playIcon.src = STOPPING_ICON;
  }

  refs.player.querySelector('header a')?.addEventListener('click', (event) => {
    event.preventDefault();
    resetPlayer();
  });
  refs.start.addEventListener('click', () => startPlayback(selectedMode));
  refs.play.addEventListener('click', togglePlayback);
  refs.prev.addEventListener('click', () => changeTrack(-1));
  refs.next.addEventListener('click', () => changeTrack(1));
  refs.aiBox?.addEventListener('click', () => {
    const expanded = refs.aiPanel.hidden;
    setAiExpanded(expanded);
    if (expanded && selectedMode === 6) showAi();
    if (expanded && selectedMode === 7) showFilm();
  });
  document.querySelector('#reportError').addEventListener('click', () => {
    location.href = `./walkman-report-error.html?word=${encodeURIComponent(refs.word.textContent || '')}`;
  });
  document.querySelector('#selectMode').addEventListener('click', () => {
    // Native tv_scene opens the same four-scene chooser on every Nice walkman page.
    refs.sceneDialog.hidden = !refs.sceneDialog.hidden;
  });
  document.querySelector('#playerMore').addEventListener('click', () => { ensureSettingDialog(); syncSettingButtons(); refs.settingDialog.hidden = !refs.settingDialog.hidden; });
  refs.sceneDialog.addEventListener('click', (event) => {
    const image = event.target.closest('img');
    if (image) {
      const images = [...refs.sceneDialog.querySelectorAll('img')];
      setScene(images.indexOf(image));
    }
    refs.sceneDialog.hidden = true;
  });
  ensureSettingDialog();
  refs.settingDialog.addEventListener('click', (event) => {
    if (!event.target.closest('.setting-sheet')) refs.settingDialog.hidden = true;
  });
  const onKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    closeScopeDialog();
    refs.sceneDialog.hidden = true;
    refs.settingDialog.hidden = true;
  };
  document.addEventListener('keydown', onKeyDown);
  refs.modePill.addEventListener('click', openScopeDialog);
  document.querySelectorAll('.mode-dots [data-android-id^="com.shanbay.sentence:id/v_indicator_"]').forEach((dot, i) => dot.addEventListener('click', () => {
    selectedModeIndex = i;
    selectedMode = MODES[i]?.type || 6;
    setModeDefaults(selectedMode);
    renderCards();
  }));

  async function boot() {
    ShanbayApi.markSource('loading');
    renderCards();
    renderWaveform();
    refs.due.textContent = '';
    refs.due.hidden = true;
    refs.start.disabled = true;
    try {
      const due = await ShanbayApi.get('/wordsapp/walkman/user_walkman').catch(() => null);
      if (due?.due_date) {
        refs.due.textContent = `随身听即将于${due.due_date}过期`;
        refs.due.hidden = false;
      }
      try {
        currentBook = await ShanbayApi.get('/wordsapp/user_material_books/current');
        const bookId = currentBook.materialbook_id || currentBook.materialbook?.id;
        syncPayload = await ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/items/sync`);
        scopeCounts[0] = (syncPayload.a_not_finished_items || []).length;
        scopeCounts[1] = (syncPayload.c_not_finished_items || []).length;
      } catch (error) {
        console.warn('walkman context unavailable', error);
      }
      await loadScope(selectedScope);
    } catch (error) {
      words = [];
      refs.start.disabled = true;
      ShanbayApi.markSource('unavailable', { reason: error.message });
      void 0;
    }
  }

  boot();

  return () => {
    playing = false;
    requestSerial += 1;
    window.clearTimeout(toastTimer);
    if (sleepTimer) window.clearTimeout(sleepTimer);
    sleepTimer = 0;
    stopAudio();
    stopBackground();
    document.removeEventListener('keydown', onKeyDown);
    scopeDialog?.remove();
    environment.cleanup();
  };
}
