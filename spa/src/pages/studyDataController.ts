// Reverse-engineered from the study-data WebView snapshot, its four tab DOM states,
// learning statistics/memory-curve/progress/check-in captures, and local SQLite data.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface StudyDataControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountStudyDataController(root: HTMLElement, controllerOptions: StudyDataControllerOptions): () => void {
  const environment = createLegacyEnvironment(root, controllerOptions);
  const document = environment.document;
  const window = environment.window;
  const location = environment.location;
  const history = environment.history;
  const navigator = globalThis.navigator;
  const ShanbayApi = createLegacyShanbayApi({
    queryClient: controllerOptions.queryClient,
    onSource(source, detail) {
      document.documentElement.dataset.shanbeiDataSource = source;
      globalThis.window.dispatchEvent(new CustomEvent('shanbei:data-source', { detail: { source, ...detail } }));
    },
  });
  window.ShanbayApi = ShanbayApi;

  const tabs = [...document.querySelectorAll('.study-data-tabs button')];
  const app = document.querySelector('#app');
  const todayPanel = app?.firstElementChild;
  if (todayPanel) {
    todayPanel.id = 'studyTodayPanel';
    todayPanel.classList.add('study-tab-panel', 'is-active');
  }
  let curvePanel = document.querySelector('#studyCurvePanel');
  let progressPanel = document.querySelector('#studyProgressPanel');
  let recordsPanel = document.querySelector('#studyRecordsPanel');
  if (app && !curvePanel) {
    curvePanel = document.createElement('section');
    curvePanel.id = 'studyCurvePanel';
    curvePanel.className = 'study-tab-panel study-data-panel';
    curvePanel.hidden = true;
    curvePanel.innerHTML = `<div class="study-card study-curve-card"><div class="study-card-head"><div><h2>\u5b66\u4e60\u8bb0\u5fc6\u66f2\u7ebf</h2><p>\u6708\u5ea6\u8bb0\u5fc6\u66f2\u7ebf</p></div><button id="memoryCurveHelp" type="button">\u4e86\u89e3\u4e00\u4e0b</button></div><div id="studyCurveLegend" class="study-curve-legend"></div><div id="studyCurveChart" class="study-curve-chart"></div><div class="study-curve-help"><strong>\u8bb0\u5fc6\u66f2\u7ebf\u600e\u4e48\u770b\uff1f</strong><p>\u8ba4\u8bc6\u7387\u8d8a\u9ad8\u3001\u66f2\u7ebf\u4e0b\u964d\u5730\u8d8a\u7f13\u6162\uff0c\u4ee3\u8868\u8bb0\u5fc6\u6548\u679c\u8d8a\u597d\u54e6~</p></div></div>`;
    app.append(curvePanel);
  }
  if (app && !progressPanel) {
    progressPanel = document.createElement('section');
    progressPanel.id = 'studyProgressPanel';
    progressPanel.className = 'study-tab-panel study-data-panel';
    progressPanel.hidden = true;
    progressPanel.innerHTML = `<div class="study-card"><div class="study-card-head"><h2>\u5355\u8bcd\u4e66\u5b66\u4e60\u8fdb\u5ea6</h2><button id="familiarityHelp" type="button">?\u719f\u7ec3\u5ea6\u662f\u4ec0\u4e48</button></div><p id="studyProgressBook" class="study-progress-book"></p><div id="studyProgressSummary" class="study-progress-summary"></div><div id="studyProgressStars" class="study-progress-stars"></div></div>`;
    app.append(progressPanel);
  }
  if (app && !recordsPanel) {
    recordsPanel = document.createElement('section');
    recordsPanel.id = 'studyRecordsPanel';
    recordsPanel.className = 'study-tab-panel study-data-panel';
    recordsPanel.hidden = true;
    recordsPanel.innerHTML = `<div class="study-card"><div class="study-card-head"><h2>\u5355\u8bcd\u5b66\u4e60\u8bb0\u5f55</h2><button id="refreshStudyRecords" type="button">\u66f4\u65b0</button></div><div id="studyLearningRecord" class="study-record-block"></div></div><div class="study-card"><div class="study-card-head"><h2>\u5355\u8bcd\u6d4b\u8bd5\u8bb0\u5f55</h2></div><div id="studyTestRecord" class="study-record-block"></div><button id="retakeVocabTest" class="study-action-button" type="button">\u91cd\u65b0\u6d4b\u8bd5</button></div><div class="study-card"><div class="study-card-head"><h2>\u5f53\u6708\u6253\u5361\u8bb0\u5f55</h2></div><div id="studyCheckinCalendar" class="study-checkin-calendar"></div></div>`;
    app.append(recordsPanel);
  }

  let activeTab = 0;
  let curveLoaded = false;
  let progressLoaded = false;
  let recordsLoaded = false;
  let toastTimer = 0;

  function setText(selector, value) {
    const node = document.querySelector(selector);
    if (node && value !== undefined && value !== null) node.textContent = String(value);
  }

  function renderDate(value) {
    const date = new Date(`${value}T00:00:00+08:00`);
    if (Number.isNaN(date.getTime())) return;
    const node = document.querySelector('.date');
    if (!node) return;
    node.innerHTML = `<span class="day">${date.getDate()}</span>${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`;
  }

  function renderWeekChart(logs) {
    const container = document.querySelector('#weekReport');
    if (!container) return;
    const rows = (logs || []).slice(-7).map((log) => {
      const minutes = Object.values(log.tasks || {}).reduce((sum, task) => sum + Number(task.used_time || 0), 0);
      return { date: log.date, minutes, amount: Object.values(log.tasks || {}).reduce((sum, task) => sum + Number(task.amount || 0), 0) };
    });
    if (!rows.length) {
      container.textContent = '';
      return;
    }
    const width = 328;
    const height = 150;
    const left = 22;
    const right = 12;
    const top = 14;
    const bottom = 26;
    const maxValue = Math.max(1, ...rows.map((row) => row.amount || row.minutes));
    const stepX = (width - left - right) / Math.max(rows.length - 1, 1);
    const points = rows.map((row, index) => ({
      ...row,
      x: left + stepX * index,
      y: height - bottom - ((row.amount || row.minutes) / maxValue) * (height - top - bottom),
    }));
    const line = points.map((point) => `${point.x},${point.y}`).join(' ');
    const area = `${left},${height - bottom} ${line} ${points.at(-1).x},${height - bottom}`;
    const grid = [0, 1, 2, 3].map((index) => {
      const y = top + ((height - top - bottom) / 3) * index;
      return `<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#e0e0e0" stroke-width="1" stroke-dasharray="2,2"/>`;
    }).join('');
    const dots = points.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="3" fill="#28bea0"/>`).join('');
    const labels = points.map((point) => {
      const date = new Date(`${point.date}T00:00:00+08:00`);
      return `<text x="${point.x}" y="${height - 7}" text-anchor="middle" font-size="9" fill="#999">${date.getMonth() + 1}/${date.getDate()}</text>`;
    }).join('');
    const values = points.filter((point) => (point.amount || point.minutes) > 0).map((point) => `<text x="${point.x}" y="${Math.max(point.y - 8, 10)}" text-anchor="middle" font-size="9" fill="#28bea0">${point.amount || point.minutes}</text>`).join('');
    container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="\u672c\u5468\u5b66\u4e60\u65f6\u957f">${grid}<polygon points="${area}" fill="#28bea0" fill-opacity="0.12"/><polyline points="${line}" fill="none" stroke="#28bea0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}${values}${labels}</svg>`;
  }

  function renderStatistics(data) {
    const review = data.review_classification || {};
    const reviewTotal = Number(review.review_a_count || 0) + Number(review.review_b_count || 0) + Number(review.review_c_count || 0);
    const reviewKnow = Number(review.review_a_count || 0);
    const reviewPercent = reviewTotal ? reviewKnow / reviewTotal * 100 : 0;
    setText('.review-per', reviewPercent.toFixed(1));
    setText('.today-review-report .tips .total .num .mathNum', reviewTotal);
    setText('.today-review-report .tips .know .mathNum-small', reviewKnow);
    setText('.today-review-report .tips .unfamilar .mathNum-small', review.review_b_count ?? 0);
    setText('.today-review-report .tips .unknow .mathNum-small', review.review_c_count ?? 0);
    setText('.today-review-report .count .count-item .mathNum-small', data.review_statistics?.['3']?.know_count ?? 0);
    const fresh = data.new_words_classification || {};
    const cells = document.querySelectorAll('.today-new-report .cell .count .mathNum');
    if (cells[0]) cells[0].textContent = String(fresh.new_count ?? 0);
    if (cells[1]) cells[1].textContent = String(fresh.new_know_count ?? 0);
    if (cells[2]) cells[2].textContent = (Number(data.new_words_recognize || 0) * 100).toFixed(1);
    const minutes = (data.weekly_checking_logs || []).reduce((sum, log) => sum + Object.values(log.tasks || {}).reduce((inner, task) => inner + Number(task.used_time || 0), 0), 0);
    setText('.week-study-time .right-title .mathNum-small', minutes);
    renderWeekChart(data.weekly_checking_logs);
    renderDate(data.date);
  }

  function resetDynamicValues() {
    const selectors = [
      '.review-per', '.today-review-report .tips .total .num .mathNum', '.today-review-report .tips .know .mathNum-small',
      '.today-review-report .tips .unfamilar .mathNum-small', '.today-review-report .tips .unknow .mathNum-small',
      '.today-review-report .count .count-item .mathNum-small', '.today-new-report .cell .count .mathNum',
      '.week-study-time .right-title .mathNum-small', '.curr-book-progress .total-percent .mathNum',
      '.curr-book-progress .increment .mathNum-small', '.current-book .info .day .mathNum',
      '.current-book .info .summary .mathNum-small',
    ];
    selectors.forEach((selector) => document.querySelectorAll(selector).forEach((node) => { node.textContent = '--'; }));
    const dateNode = document.querySelector('.date');
    if (dateNode) dateNode.textContent = '--';
    const week = document.querySelector('#weekReport');
    if (week) week.textContent = '\u6b63\u5728\u8bfb\u53d6\u5b66\u4e60\u6570\u636e\u2026';
  }

  function switchTab(index) {
    activeTab = Math.max(0, Math.min(3, Number(index) || 0));
    tabs.forEach((tab, tabIndex) => {
      tab.classList.toggle('is-active', tabIndex === activeTab);
      tab.setAttribute('aria-selected', String(tabIndex === activeTab));
    });
    [todayPanel, curvePanel, progressPanel, recordsPanel].forEach((panel, panelIndex) => {
      if (!panel) return;
      panel.hidden = panelIndex !== activeTab;
      panel.classList.toggle('is-active', panelIndex === activeTab);
    });
    if (activeTab === 1) loadCurve();
    if (activeTab === 2) loadProgress();
    if (activeTab === 3) loadRecords();
  }

  async function loadCurve() {
    if (curveLoaded || !curvePanel) return;
    curveLoaded = true;
    try {
      const data = await ShanbayApi.get('/wordsapp/user_memory_curve');
      renderCurve(data);
      ShanbayApi.markSource('api', { tab: 'memory-curve' });
    } catch (error) {
      curveLoaded = false;
      showInlineError('#studyCurveChart', error.message);
    }
  }

  function renderCurve(data) {
    const chart = document.querySelector('#studyCurveChart');
    const legend = document.querySelector('#studyCurveLegend');
    if (!chart) return;
    const days = (data.day || []).map(Number);
    const series = [
      { key: 'memory_ratio', label: '\u60a8\u7684\u5b66\u4e60\u8bb0\u5fc6\u66f2\u7ebf', color: '#28bea0' },
      { key: 'cmonth_memory_ratio', label: '\u6708\u5ea6\u8bb0\u5fc6\u66f2\u7ebf', color: '#ffc652' },
      { key: 'lmonth_memory_ratio', label: '\u827e\u5bbe\u6d69\u65af\u9057\u5fd8\u66f2\u7ebf', color: '#7aa7ff' },
    ];
    const width = 340;
    const height = 220;
    const left = 38;
    const right = 12;
    const top = 16;
    const bottom = 34;
    const point = (value, index) => ({
      x: left + (index / Math.max(days.length - 1, 1)) * (width - left - right),
      y: top + (1 - Math.max(0, Math.min(1, Number(value)))) * (height - top - bottom),
    });
    const grid = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((tick) => {
      const y = top + (1 - tick / 100) * (height - top - bottom);
      return `<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#eceff1" stroke-width="1"/><text x="4" y="${y + 3}" font-size="9" fill="#999">${tick}%</text>`;
    }).join('');
    const xIndexes = [0, 2, 4, 6, 8, 10, 12, 14, 15, 16, 17, 18, 19, 20].filter((index) => index < days.length);
    const xLabels = xIndexes.map((index) => {
      const x = left + (index / Math.max(days.length - 1, 1)) * (width - left - right);
      return `<text x="${x}" y="${height - 8}" text-anchor="middle" font-size="8" fill="#999">${days[index] === 0 ? '\u4eca' : days[index]}</text>`;
    }).join('');
    const paths = series.map((item) => {
      const values = data[item.key] || [];
      const points = values.slice(0, days.length).map((value, index) => point(value, index));
      const polyline = points.map((entry) => `${entry.x},${entry.y}`).join(' ');
      const dots = points.map((entry) => `<circle cx="${entry.x}" cy="${entry.y}" r="2" fill="${item.color}"/>`).join('');
      return `<polyline points="${polyline}" fill="none" stroke="${item.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
    }).join('');
    chart.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="\u5b66\u4e60\u8bb0\u5fc6\u66f2\u7ebf">${grid}${xLabels}${paths}</svg>`;
    if (legend) legend.innerHTML = series.map((item) => `<span><i style="background:${item.color}"></i>${item.label}</span>`).join('');
  }

  async function loadProgress() {
    if (progressLoaded || !progressPanel) return;
    progressLoaded = true;
    try {
      const current = await ShanbayApi.get('/wordsapp/user_material_books/current');
      const bookId = current.materialbook_id || current.materialbook?.id;
      const [progress, curve] = await Promise.all([
        ShanbayApi.get(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/words/learning_progress`),
        ShanbayApi.get('/wordsapp/user_memory_curve').catch(() => ({})),
      ]);
      renderProgress(current, progress, curve);
      ShanbayApi.markSource('api', { tab: 'learning-progress' });
    } catch (error) {
      progressLoaded = false;
      showInlineError('#studyProgressSummary', error.message);
    }
  }

  function renderProgress(current, progress, curve) {
    const counts = (progress.learning_items_counts || []).map(Number);
    const total = Number(current.total_count || current.materialbook?.total_count || 0);
    const learned = counts.reduce((sum, value) => sum + value, 0);
    const ratio = total ? learned / total * 100 : 0;
    const weighted = counts.reduce((sum, value, index) => sum + value * (index + 1), 0);
    const familiarity = learned ? weighted / learned / 100 : 0;
    const dailyAmount = Math.max(1, Number(current.new_count || 0) + Number(current.review_count || 0));
    const remainingDays = Math.ceil((Number(progress.pending_new_vocab_count || 0) + Number(progress.pending_simple_items_count || 0)) / dailyAmount);
    const finishDate = new Date();
    finishDate.setDate(finishDate.getDate() + remainingDays);
    setText('#studyProgressBook', current.materialbook?.name || '');
    const summary = document.querySelector('#studyProgressSummary');
    if (summary) {
      summary.innerHTML = `<div class="study-progress-ring"><strong>${ratio.toFixed(1)}%</strong><span>\u5b66\u4e60\u5b8c\u6210\u9884\u8ba1\u8fd8\u8981\uff1a${remainingDays}\u5929</span><small>${finishDate.getFullYear()}\u5e74${String(finishDate.getMonth() + 1).padStart(2, '0')}\u6708${String(finishDate.getDate()).padStart(2, '0')}\u65e5</small></div><div class="study-progress-meta"><span>\u5e73\u5747\u719f\u7ec3\u5ea6\uff1a<strong>${familiarity.toFixed(2)}</strong></span><span>\u603b\u8bcd\u6570\uff1a${total}</span><span>\u5df2\u5b66\u4e60\uff1a${learned}</span><span>\u672a\u5b66\u4e60\uff1a${progress.unlearned_items_count ?? 0}</span><span>\u7b80\u5355\u8bcd\uff1a${progress.simple_learned_items_count ?? 0}</span></div>`;
    }
    const stars = document.querySelector('#studyProgressStars');
    if (stars) {
      const labels = ['1\u661f', '2\u661f', '3\u661f', '4\u661f', '5\u661f'];
      stars.innerHTML = `<div class="study-star-row"><span>\u672a\u5b66\u4e60</span><b>${progress.unlearned_items_count ?? 0}</b></div>` +
        labels.map((label, index) => `<div class="study-star-row"><span>${label}</span><i style="--fill:${(index + 1) * 20}%"></i><b>${counts[index] || 0}</b></div>`).join('');
    }
  }

  async function loadRecords() {
    if (recordsLoaded || !recordsPanel) return;
    recordsLoaded = true;
    try {
      const [log, tests, calendar] = await Promise.all([
        ShanbayApi.get('/uc/checkin/log').catch(() => null),
        ShanbayApi.get('/wordsapp/vocab_test/vocab_test_logs', { ipp: 30, page: 1 }).catch(() => ({ objects: [], total: 0 })),
        ShanbayApi.get('/uc/checkin/calendar/dates').catch(() => ({ logs: [], checkin_days_num: 0 })),
      ]);
      renderRecords(log, tests, calendar);
      ShanbayApi.markSource('api', { tab: 'study-records' });
    } catch (error) {
      recordsLoaded = false;
      showInlineError('#studyLearningRecord', error.message);
    }
  }

  function renderRecords(log, tests, calendar) {
    const learning = document.querySelector('#studyLearningRecord');
    if (learning) {
      const tasks = (log?.tasks || []).map((task) => `${task.operation || ''}${task.name || ''} ${task.num || 0}${task.unit || ''}`).join('  ');
      learning.innerHTML = log
        ? `<div class="study-record-line"><strong>${log.date || '--'}</strong><span>\u8fde\u7eed\u6253\u5361 ${log.checkin_days_num || 0} \u5929</span></div><p>${tasks || ''}</p>`
        : '<p class="study-empty">\u6682\u65e0\u5b66\u4e60\u8bb0\u5f55</p>';
    }
    const test = document.querySelector('#studyTestRecord');
    if (test) {
      const total = Number(tests?.total || 0);
      const latest = (tests?.objects || [])[0];
      test.innerHTML = `<div class="study-record-line"><strong>\u5386\u53f2\u6d4b\u8bd5\u8bcd\u6c47\u91cf</strong><span>${latest?.word || '\u6682\u65e0'}</span></div><p>\u6d4b\u8bd5\u8bb0\u5f55\uff1a${total} \u6b21</p>`;
    }
    const calendarNode = document.querySelector('#studyCheckinCalendar');
    if (calendarNode) renderCalendar(calendarNode, calendar || {});
  }

  function renderCalendar(container, calendar) {
    const checked = new Set((calendar.logs || []).map((item) => item.date));
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let index = 0; index < firstDay; index += 1) cells.push('<i></i>');
    for (let day = 1; day <= days; day += 1) {
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push(`<span class="${checked.has(date) ? 'is-checked' : ''}">${day}</span>`);
    }
    container.innerHTML = `<div class="study-calendar-title">${year}\u5e74${month + 1}\u6708 \u00b7 \u7d2f\u8ba1\u6253\u5361 ${calendar.checkin_days_num || 0} \u5929</div><div class="study-calendar-week">${['SUN','MON','TUE','WED','THU','FRI','SAT'].map((day) => `<b>${day}</b>`).join('')}</div><div class="study-calendar-grid">${cells.join('')}</div>`;
  }

  function showInlineError(selector, message) {
    const node = document.querySelector(selector);
    if (node) node.innerHTML = `<p class="study-empty">\u5b66\u4e60\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${message || '\u672a\u77e5\u9519\u8bef'}</p>`;
  }

  function showInfo(title, body) {
    let dialog = document.querySelector('#studyInfoDialog');
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.id = 'studyInfoDialog';
      dialog.className = 'study-info-dialog';
      dialog.innerHTML = '<div class="study-info-sheet"><h2></h2><div></div><button type="button">\u77e5\u9053\u4e86</button></div>';
      document.querySelector('#app')?.append(dialog);
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog || event.target.closest('button')) dialog.hidden = true;
      });
    }
    dialog.querySelector('.study-info-sheet > h2').textContent = title;
    dialog.querySelector('.study-info-sheet > div').innerHTML = body;
    dialog.hidden = false;
  }

  tabs.forEach((tab, index) => {
    tab.dataset.tab = String(index);
    tab.setAttribute('role', 'tab');
    tab.addEventListener('click', () => switchTab(index));
  });
  document.querySelector('#memoryCurveHelp')?.addEventListener('click', () => showInfo(
    '\u8bb0\u5fc6\u66f2\u7ebf\u600e\u4e48\u770b\uff1f',
    '<p>\u8ba4\u8bc6\u7387\u8d8a\u9ad8\u3001\u66f2\u7ebf\u4e0b\u964d\u5730\u8d8a\u7f13\u6162\uff0c\u4ee3\u8868\u8bb0\u5fc6\u6548\u679c\u8d8a\u597d\u54e6~</p><h3>Tips</h3><p>\u5728\u5b66\u4e60\u8fc7\u7a0b\u4e2d\uff0c\u771f\u5b9e\u5730\u6807\u8bb0\u300c\u8ba4\u8bc6\u300d\u548c\u300c\u63d0\u793a\u4e00\u4e0b\u300d\u53ef\u4ee5\u8ba9\u9884\u6d4b\u66f2\u7ebf\u66f4\u52a0\u51c6\u786e\uff0c\u4e5f\u4f1a\u5e2e\u52a9\u6211\u4eec\u5b89\u6392\u66f4\u9002\u5408\u4f60\u7684\u590d\u4e60\u5185\u5bb9\u3002</p>'
  ));
  document.querySelector('#familiarityHelp')?.addEventListener('click', () => showInfo(
    '\u719f\u7ec3\u5ea6\u662f\u4ec0\u4e48\uff1f',
    '<p>\u6247\u8d1d\u6839\u636e\u4f60\u5bf9\u6bcf\u4e2a\u5355\u8bcd\u5b66\u4e60\u6b21\u6570\u548c\u64cd\u4f5c\uff0c\u6d4b\u7b97\u51fa\u4f60\u7684\u8ba4\u77e5\u719f\u7ec3\u5ea6\u3002</p><h3>\u719f\u7ec3\u5ea6\u6709\u4ec0\u4e48\u7528\uff1f</h3><p>\u7b97\u6cd5\u4f1a\u6839\u636e\u4f60\u7684\u8bb0\u5fc6\u66f2\u7ebf\uff0c\u5c06\u719f\u7ec3\u5ea6\u548c\u5b66\u4e60\u95f4\u9694\u4f5c\u4e3a\u53c2\u6570\u5b89\u6392\u590d\u4e60\u3002</p>'
  ));
  document.querySelector('#refreshStudyRecords')?.addEventListener('click', () => { recordsLoaded = false; loadRecords(); });
  document.querySelector('#retakeVocabTest')?.addEventListener('click', () => controllerOptions.navigateInternal('/vocab-size'));

  async function boot() {
    ShanbayApi.markSource('loading');
    resetDynamicValues();
    try {
      const data = await ShanbayApi.get('/wordsapp/learning_statistics/daily');
      renderStatistics(data);
      ShanbayApi.markSource('api');
    } catch (error) {
      console.warn('study data live API unavailable', error.status || error.message);
      ShanbayApi.markSource('unavailable', { reason: error.status || error.message });
      const week = document.querySelector('#weekReport');
      if (week) week.textContent = `\u5b66\u4e60\u6570\u636e\u8bfb\u53d6\u5931\u8d25\uff1a${error.message}`;
    }
  }

  switchTab(0);
  boot();

  return () => {
    window.clearTimeout(toastTimer);
    environment.cleanup();
  };
}
