import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '@/api/client';
import { useExternalStylesheets } from '@/host/useExternalStylesheets';

const STYLES = [
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/9807b6dbad26d9cc.css',
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/6af2531c47a5f40f.css',
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/fd6ef1039ed1e4ec.css',
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/e3f2b86980f84f3c.css',
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/0f5e1bbb46ec011a.css',
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/a3b835d86a4e546d.css',
  '/vocab-quiz-assets/origin/assets.baydn.com/web_static/word-next/_next/static/css/80c62f11ae681592.css',
];
const BACKGROUND = "/vocab-quiz-assets/origin/media-image1.baydn.com/storage_media_image/yfjenw/8204a96697f75c93447854e80c114d9d.7ddbae88a62262595ed9dfe060cbdf62.png";
const BACKGROUND_DARK = "/vocab-quiz-assets/origin/media-image1.baydn.com/storage_media_image/yfjenw/da64f1ca638aced4e804e6a6a4f063b0.9e3415924cde6ea50b180feba4410e7f.png";
const LEVEL_VALUES = [2000, 3000, 4000, 5000, 6000, 8000, 10000, 24000];
const LEVEL_LABELS = ['2k', '3k', '4k', '5k', '6k', '8k', '10k', '24k'];
const DISTRIBUTION_VALUES = [15, 25, 38, 52, 68, 82, 100, 120];

interface SizeDocument {
  comment?: string;
  comment_title?: string;
  vocab_level?: string;
  app_level?: string;
  ad_url?: string;
}

interface SizeLog {
  id: string;
  size: number;
  test_type: number;
  vocabtestid?: string;
  over_rate?: number;
  created_at?: string;
  updated_at?: string;
  size_doc?: SizeDocument;
  share_info?: string;
}

interface SizeListResponse {
  objects: SizeLog[];
  ipp: number;
  page: number;
  total: number;
}

function EChart({ option }: { option: Record<string, unknown> }) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let disposed = false;
    let chart: { setOption: (value: Record<string, unknown>, replace?: boolean) => void; resize: () => void; dispose: () => void } | undefined;
    let observer: ResizeObserver | undefined;
    void import('echarts').then((module) => {
      if (disposed) return;
      chart = module.init(host, undefined, { renderer: 'svg' });
      chart.setOption(option, true);
      observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => chart?.resize());
      observer?.observe(host);
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      chart?.dispose();
    };
  }, [option]);
  return <div ref={hostRef} className="h-full w-full" />;
}

function formatRecordDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
}

function formatChartDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
}

function DistributionCard({ result }: { result: SizeLog }) {
  const activeIndex = useMemo(() => {
    const index = LEVEL_VALUES.findIndex((value) => value > Number(result.size || 0));
    return index === -1 ? LEVEL_VALUES.length - 1 : index;
  }, [result.size]);
  const overRate = Math.round(100 * Number(result.over_rate || 0));
  const maxValue = Math.max(...DISTRIBUTION_VALUES);
  const option = useMemo(() => ({
    animation: false,
    tooltip: { show: false },
    grid: { left: 0, right: 0, top: 36, bottom: 20, containLabel: false },
    xAxis: {
      type: 'category',
      data: LEVEL_LABELS,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: 'rgba(0,0,0,0.4)', fontSize: 10 },
    },
    yAxis: {
      type: 'value', min: 0, max: Math.round(1.08 * maxValue), interval: Math.round(0.4 * maxValue),
      axisLine: { show: false }, axisTick: { show: false }, axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'rgba(0,0,0,0.06)', type: 'solid', width: 1 } },
    },
    series: [{
      type: 'bar', silent: true,
      data: DISTRIBUTION_VALUES.map((value, index) => ({
        value,
        itemStyle: index === activeIndex
          ? { color: { type: 'linear', x: 0, y: 1, x2: 0, y2: 0, colorStops: [{ offset: 0, color: '#28BEA0' }, { offset: 1, color: '#E3F3ED' }] } }
          : { color: '#E3F3ED' },
        label: index === activeIndex ? {
          show: true, position: 'top', distance: 24, formatter: `超 ${overRate}% 用户`,
          backgroundColor: '#000', color: '#fff', fontSize: 12, width: 78, height: 16,
          align: activeIndex <= 1 ? 'left' : activeIndex >= LEVEL_LABELS.length - 2 ? 'right' : 'center',
          verticalAlign: 'middle', lineHeight: 16, padding: [6, 6], borderRadius: 8,
        } : { show: false },
      })),
      barCategoryGap: '4%',
      itemStyle: { borderRadius: [6, 6, 0, 0] },
      markPoint: {
        symbol: 'circle', symbolSize: 8,
        data: [{ xAxis: activeIndex, yAxis: DISTRIBUTION_VALUES[activeIndex], itemStyle: { color: '#fff', borderColor: '#28BEA0', borderWidth: 2 }, label: { show: false } }],
      },
      markLine: {
        silent: true, symbol: 'none', label: { show: false },
        data: [[
          { xAxis: activeIndex, yAxis: 0, lineStyle: { color: '#28BEA0', type: 'dashed', width: 1 } },
          { xAxis: activeIndex, yAxis: DISTRIBUTION_VALUES[activeIndex] },
        ]],
      },
    }],
  }), [activeIndex, overRate, maxValue]);
  return (
    <div className="relative rounded-2xl border border-white bg-white/30 p-3 backdrop-blur-sm dark:border-[transparent] dark:bg-white/10" style={{ marginTop: 24 }}>
      <div className="text-black/64 text-white/64 mb-[10px] text-[14px] leading-[20px]">词汇人群分布</div>
      <div className="h-[204px] rounded-[23px] border-2 border-[#EDF3F1] bg-[linear-gradient(180deg,#F3FDF8_0%,#FFFFFF_100%)] p-4 dark:border-[transparent] dark:bg-[linear-gradient(180deg,#383838_0%,#383838_100%)]">
        <EChart option={option} />
      </div>
    </div>
  );
}

function EmptyResult({ onStart }: { onStart: () => void }) {
  return (
    <div className="text-black/88 mt-6 text-[14px] leading-[20px] dark:text-white/90">
      <div className="text-[18px] font-semibold leading-[26px]">还没有数据哦！快来测试一下吧！</div>
      <div className="mt-2">扇贝智能词汇量测试，根据你的答题水平AI出题，最终测算出你的词汇量</div>
      <div className="mt-6">
        <button className="flex h-11 w-full select-none items-center justify-center rounded-full bg-black text-[16px] font-semibold active:opacity-80 dark:bg-white/10" type="button" onClick={onStart} data-webview-node="text:开始测试">
          <span className="bg-[linear-gradient(90deg,_#7DB1F7_0%,_#FAB8CA_100%)] bg-clip-text text-transparent">开始测试</span>
        </button>
      </div>
      <div className="text-black/64 dark:text-white/64 mt-4">
        <div>Tips?</div>
        <div className="mt-[7px]">1.需要至少测试35道选择题，时间约3分钟<br /><br />2.词汇量测试结果受答题状态影响，建议在安静环境下完成</div>
      </div>
    </div>
  );
}

function HistorySection({ testType, logs, onDelete }: { testType: number; logs: SizeLog[]; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [records, setRecords] = useState<SizeLog[]>(logs);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(logs.length >= 5);
  const [loading, setLoading] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRecords(logs);
    setPage(1);
    setHasMore(logs.length >= 5);
    setEditing(false);
  }, [logs, testType]);

  const loadPage = useCallback(async (nextPage: number) => {
    if (loading) return;
    setLoading(true);
    try {
      const payload = await apiRequest<SizeListResponse>(`/shanbay-api/vocabtest/uservocabsizelog/?test_type=${testType}&ipp=20&page=${nextPage}`);
      setRecords((values) => nextPage === 1 ? payload.objects : [...values, ...payload.objects]);
      setPage(nextPage);
      setHasMore(payload.objects.length >= payload.ipp && nextPage * payload.ipp < payload.total);
    } finally {
      setLoading(false);
    }
  }, [loading, testType]);

  useEffect(() => {
    const host = loadMoreRef.current;
    if (!host || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) void loadPage(page + 1);
    }, { rootMargin: '200px' });
    observer.observe(host);
    return () => observer.disconnect();
  }, [hasMore, loadPage, page]);

  const chartData = useMemo(() => {
    const values = [...records].filter((entry) => entry.size > 0)
      .sort((left, right) => new Date(left.updated_at || '').getTime() - new Date(right.updated_at || '').getTime())
      .slice(-5);
    return { dates: values.map((entry) => formatChartDate(entry.updated_at)), sizes: values.map((entry) => entry.size) };
  }, [records]);

  const historyOption = useMemo(() => {
    const maxValue = chartData.sizes.length ? Math.max(...chartData.sizes) : 0;
    const rawInterval = maxValue <= 0 ? 100 : maxValue / 3;
    const interval = rawInterval >= 500 ? 500 * Math.ceil(rawInterval / 500)
      : rawInterval >= 100 ? 100 * Math.ceil(rawInterval / 100)
        : rawInterval >= 50 ? 50 * Math.ceil(rawInterval / 50)
          : rawInterval >= 10 ? 10 * Math.ceil(rawInterval / 10) : Math.ceil(rawInterval);
    return {
      animation: false,
      grid: { left: 40, right: 20, top: 16, bottom: 28 },
      tooltip: { trigger: 'item', formatter: '{b}<br/>{c} ?', backgroundColor: '#000', borderColor: 'transparent', textStyle: { color: '#fff', fontSize: 12 }, padding: [6, 10] },
      xAxis: { type: 'category', data: chartData.dates, boundaryGap: false, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: 'rgba(0,0,0,0.4)', fontSize: 10 } },
      yAxis: { type: 'value', min: 0, max: 3 * interval, interval, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: 'rgba(0,0,0,0.06)', type: 'dashed' } }, axisLabel: { color: 'rgba(0,0,0,0.4)', fontSize: 10, formatter: (value: number) => value === 0 ? '' : String(Math.round(value)) } },
      series: [{ type: 'line', data: chartData.sizes, smooth: true, symbol: 'circle', symbolSize: 10, itemStyle: { color: '#fff', borderColor: '#28BEA0', borderWidth: 2 }, lineStyle: { color: '#28BEA0', width: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(40,190,160,0.25)' }, { offset: 1, color: 'rgba(40,190,160,0.02)' }] } } }],
    };
  }, [chartData]);

  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-white bg-white/30 backdrop-blur-sm dark:border-[transparent] dark:border-white/10 dark:bg-white/5">
      {chartData.sizes.length > 0 ? (
        <div className="p-3 pb-0">
          <div className="text-black/88 text-[16px] font-semibold dark:text-white/90">历史记录</div>
          <div className="mt-3 h-[193px] rounded-[23px] border-2 border-[#EDF3F1] bg-[linear-gradient(180deg,#F3FDF8_0%,#FFFFFF_100%)] px-2 py-1 dark:border-[transparent] dark:bg-[linear-gradient(180deg,#383838_0%,#383838_100%)]">
            <EChart option={historyOption} />
          </div>
        </div>
      ) : null}
      <div className="px-3 pb-3">
        <div className="flex items-center justify-between pt-3">
          <div className="text-[14px] text-black/65 dark:text-white/65">详细记录</div>
          <button className="select-none text-[12px] text-black/65 active:opacity-60 dark:text-white/65" type="button" onClick={() => setEditing((value) => !value)} data-webview-node="text:编辑">{editing ? '完成' : '编辑'}</button>
        </div>
        <div className="pt-2">
          {records.length === 0 ? <div className="py-4 text-center text-[13px] text-black/40 dark:text-white/40">暂无记录</div> : null}
          {records.map((entry, index) => (
            <div key={entry.id}>
              <div className="flex items-center justify-between py-2">
                <div className="text-[14px] text-black/65 dark:text-white/65">{formatRecordDate(entry.updated_at)}</div>
                <div className="flex items-center gap-2">
                  <div className="text-black/88 text-[16px] font-semibold dark:text-white/90">{entry.size.toLocaleString('en-US')}</div>
                  {editing ? <button className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#ff3b30] text-[11px] leading-none text-white" type="button" onClick={() => onDelete(entry.id)} data-webview-node="text:删除"><img className="h-[14px] w-[14px] object-contain" src="/apk-resources/res/drawable-xxhdpi/biz_icon_minus.png" alt=""/></button> : null}
                </div>
              </div>
              {index < records.length - 1 ? <div className="bg-black/8 dark:bg-white/8 h-px" /> : null}
            </div>
          ))}
          <div ref={loadMoreRef} className="flex justify-center py-3">{loading ? <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#28bea0] border-t-transparent" /> : null}</div>
        </div>
      </div>
    </div>
  );
}

export function VocabSizeResultPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const source = params.get('source') || '';
  const requestedType = Number(params.get('test_type'));
  const oldSourceWithoutType = source === 'old_vocab_quiz' && !requestedType;
  const [activeType, setActiveType] = useState(requestedType === 2 ? 2 : 1);
  const [resolvedType, setResolvedType] = useState(!oldSourceWithoutType);
  const [result, setResult] = useState<SizeLog | null>(null);
  const [history, setHistory] = useState<SizeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState('');
  const [toast, setToast] = useState('');
  useExternalStylesheets(STYLES);

  useEffect(() => {
    if (!oldSourceWithoutType) return;
    let cancelled = false;
    void Promise.all([
      apiRequest<SizeLog>('/shanbay-api/vocabtest/uservocabsizelog/current?test_type=1').catch(() => null),
      apiRequest<SizeLog>('/shanbay-api/vocabtest/uservocabsizelog/current?test_type=2').catch(() => null),
    ]).then(([reading, listening]) => {
      if (cancelled) return;
      if (reading?.size) setActiveType(1);
      else if (listening?.size) setActiveType(2);
      else navigate('/vocab-size?mode=watch&from=overview', { replace: true });
      setResolvedType(true);
    });
    return () => { cancelled = true; };
  }, [navigate, oldSourceWithoutType]);

  const loadResult = useCallback(async () => {
    if (!resolvedType) return;
    setLoading(true);
    setError('');
    try {
      const current = await apiRequest<SizeLog | { objects?: SizeLog[] }>(`/shanbay-api/vocabtest/uservocabsizelog/current?test_type=${activeType}`);
      const value = current && 'size' in current ? current : current?.objects?.[0] || null;
      setResult(value);
      if (value) {
        const payload = await apiRequest<SizeListResponse>(`/shanbay-api/vocabtest/uservocabsizelog/?test_type=${activeType}&ipp=5&page=1`);
        setHistory(payload.objects || []);
      } else {
        setHistory([]);
      }
    } catch (reason) {
      setResult(null);
      setHistory([]);
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }, [activeType, resolvedType]);

  useEffect(() => { void loadResult(); }, [loadResult]);

  const startTest = () => navigate(`/vocab-size?mode=${activeType === 2 ? 'listen' : 'watch'}&from=overview`, { replace: true });
  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 1800);
  };
  const share = async () => {
    if (!result) return;
    const payload = { title: '词汇量测试', text: result.share_info || `${result.size}`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(payload);
      else await navigator.clipboard.writeText(`${payload.text} ${payload.url}`);
    } catch {}
  };
  const removeRecord = async () => {
    if (!deleteId) return;
    try {
      await apiRequest('/shanbay-api/vocabtest/uservocabsizelog/', { method: 'DELETE', body: JSON.stringify({ ids: deleteId }) });
      setDeleteId('');
      showToast('已删除');
      await loadResult();
    } catch {
      setDeleteId('');
      showToast('\u5220\u9664\u5931\u8d25');
    }
  };

  return (
    <div className="vocab-quiz-root" data-webview-evidence="runtime-evidence/native-vocab-quiz-20261113/quiz.html | runtime-evidence/native-vocab-quiz-20261113/localization.json | runtime-evidence/vocab-quiz-result-page.js">
      <div className="flex h-screen flex-col bg-full bg-no-repeat" style={{ paddingTop: 80, backgroundImage: `url(${BACKGROUND})` }}>
        <div id="shanbay-immersive-navbar" className="navbar" style={{ paddingTop: 24 }}>
          <div className="navbar-wrapper" style={{ height: 56 }}>
            <div className="navbar-back navbar-back--android" role="button" tabIndex={0} aria-label="返回" onClick={() => navigate(-1)} onKeyDown={(event) => { if (event.key === 'Enter') navigate(-1); }} data-webview-node="aria:返回" />
            <div className="navbar-title navbar-title--center"><div className="navbar-title-inner"><div className="text-[16px] font-semibold text-[#333] sm:text-[18px] dark:text-[#f0f0f0]">词汇量测试</div></div></div>
            <div className="navbar-right">
              <button className="flex select-none items-center" type="button" aria-label="分享" onClick={() => void share()} data-webview-node="text:分享">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="block dark:hidden"><path d="M5.31 20.5a1.8 1.8 0 0 1-1.29-.53A1.8 1.8 0 0 1 3.5 18.7V5.3c0-.51.18-.94.53-1.29.35-.34.77-.51 1.28-.51h5.56c.21 0 .39.07.54.22.14.14.21.32.21.53s-.07.39-.21.53a.73.73 0 0 1-.54.22H5.31a.3.3 0 0 0-.21.1.3.3 0 0 0-.1.2v13.4c0 .08.03.15.1.21.06.06.13.1.21.1h13.38c.08 0 .15-.04.21-.1a.3.3 0 0 0 .1-.21v-5.56c0-.21.07-.39.22-.53a.73.73 0 0 1 .53-.22c.21 0 .39.07.53.22.14.14.22.32.22.53v5.56c0 .5-.18.93-.53 1.28-.35.35-.77.53-1.28.53H5.31ZM19 6.05 10.25 14.8a.6.6 0 0 1-.52.21.64.64 0 0 1-.53-.21.69.69 0 0 1-.22-.53c0-.2.08-.38.22-.53L17.95 5H14.75c-.21 0-.39-.07-.53-.22a.73.73 0 0 1-.22-.53c0-.21.07-.39.22-.53.14-.14.32-.22.53-.22h4.85c.26 0 .47.09.64.26.17.17.26.39.26.65v4.85c0 .21-.07.39-.22.53a.73.73 0 0 1-.53.22c-.21 0-.39-.07-.53-.22a.73.73 0 0 1-.22-.53V6.05Z" fill="currentColor" fillOpacity=".88"/></svg>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="hidden dark:block"><path d="M5.31 20.5a1.8 1.8 0 0 1-1.29-.53A1.8 1.8 0 0 1 3.5 18.7V5.3c0-.51.18-.94.53-1.29.35-.34.77-.51 1.28-.51h5.56c.21 0 .39.07.54.22.14.14.21.32.21.53s-.07.39-.21.53a.73.73 0 0 1-.54.22H5.31a.3.3 0 0 0-.21.1.3.3 0 0 0-.1.2v13.4c0 .08.03.15.1.21.06.06.13.1.21.1h13.38c.08 0 .15-.04.21-.1a.3.3 0 0 0 .1-.21v-5.56c0-.21.07-.39.22-.53a.73.73 0 0 1 .53-.22c.21 0 .39.07.53.22.14.14.22.32.22.53v5.56c0 .5-.18.93-.53 1.28-.35.35-.77.53-1.28.53H5.31ZM19 6.05 10.25 14.8a.6.6 0 0 1-.52.21.64.64 0 0 1-.53-.21.69.69 0 0 1-.22-.53c0-.2.08-.38.22-.53L17.95 5H14.75c-.21 0-.39-.07-.53-.22a.73.73 0 0 1-.22-.53c0-.21.07-.39.22-.53.14-.14.32-.22.53-.22h4.85c.26 0 .47.09.64.26.17.17.26.39.26.65v4.85c0 .21-.07.39-.22.53a.73.73 0 0 1-.53.22c-.21 0-.39-.07-.53-.22a.73.73 0 0 1-.22-.53V6.05Z" fill="currentColor"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="mx-auto w-full max-w-[620px] flex-1 px-4 pb-6">
            <div className="mx-auto flex h-10 w-full max-w-[343px] rounded-full bg-black bg-opacity-[0.04] p-1 dark:bg-white dark:bg-opacity-[0.10]">
              <button className={`text-black/88 flex-1 select-none rounded-full py-[7px] text-center text-[14px] transition-all dark:text-white/90 ${activeType === 1 ? 'bg-white/90 font-semibold [box-shadow:0_2px_20px_0_rgba(0,_0,_0,_0.06)] dark:bg-black/65' : 'font-medium'}`} type="button" onClick={() => { setActiveType(1); setResolvedType(true); }} data-webview-node="text:阅读词汇量">阅读词汇量</button>
              <button className={`text-black/88 flex-1 select-none rounded-full py-[7px] text-center text-[14px] transition-all dark:text-white/90 ${activeType === 2 ? 'bg-white/90 font-semibold [box-shadow:0_2px_20px_0_rgba(0,_0,_0,_0.06)] dark:bg-black/65' : 'font-medium'}`} type="button" onClick={() => { setActiveType(2); setResolvedType(true); }} data-webview-node="text:听力词汇量">听力词汇量</button>
            </div>
            {loading ? <div className="mt-20 flex justify-center"><span className="inline-block h-9 w-9 animate-spin rounded-full border-[3px] border-[#28bea0] border-t-transparent" /></div> : null}
            {!loading && !result && !error ? <EmptyResult onStart={startTest} /> : null}
            {!loading && !result && error ? <EmptyResult onStart={startTest} /> : null}
            {!loading && result ? (
              <div className="text-black/88 mt-4 flex flex-col dark:text-white/90">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-[6px]"><span className="font-inter text-[28px] font-black leading-[34px]">{result.size.toLocaleString('en-US')}</span><span className="text-[14px]">词</span></div>
                    <button className="flex shrink-0 select-none items-center gap-0.5 text-xs text-black/65 dark:text-white/65" type="button" onClick={startTest} data-webview-node="text:重新测试">重新测试<span aria-hidden="true"><img className="native-chevron-icon" src="/apk-resources/res/drawable-xxhdpi/biz_app_sdk_icon_arrow_right.png" alt=""/></span></button>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    {result.size_doc?.comment ? <div className="relative"><span className="relative z-10 text-[16px] font-semibold leading-[24px]">{result.size_doc.comment}</span><span className="absolute left-1/2 top-[16px] h-[6px] w-[70%] -translate-x-1/2 bg-gradient-to-l from-[rgba(255,113,231,0.8)] to-[rgba(113,163,255,0.8)] blur-[2px]" /></div> : <span />}
                  </div>
                </div>
                <DistributionCard result={result} />
                <HistorySection testType={activeType} logs={history} onDelete={setDeleteId} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {deleteId ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4" role="presentation">
          <section className="w-full max-w-[588px] rounded-2xl bg-white p-5 text-center dark:bg-[#2a2a2a]" role="dialog" aria-modal="true" aria-labelledby="delete-history-title">
            <h2 id="delete-history-title" className="text-[17px] font-semibold text-black/88 dark:text-white/90">确定要删除该条历史数据吗？</h2>
            <p className="mt-2 text-[14px] leading-[21px] text-black/65 dark:text-white/65">删除之后，该条历史数据不会恢复，请千万三思喔！</p>
            <div className="mt-5 grid grid-cols-2 gap-3"><button className="h-11 rounded-full bg-black/5 text-[15px] font-semibold" type="button" onClick={() => setDeleteId('')} data-webview-node="text:取消">取消</button><button className="h-11 rounded-full bg-[#ff3141] text-[15px] font-semibold text-white" type="button" onClick={() => void removeRecord()} data-webview-node="text:删除">删除</button></div>
          </section>
        </div>
      ) : null}
      {toast ? <div className="fixed bottom-8 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-black/85 px-4 py-2 text-[13px] text-white" role="status">{toast}</div> : null}
    </div>
  );
}
