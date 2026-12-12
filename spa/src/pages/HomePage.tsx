import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  arrangeNextTurn,
  homeOverviewQueryOptions,
  homeSoupQueryOptions,
  type LearningStatuses,
  type HomeOverview,
} from '@/api/shanbayApi';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { homeMarkup } from '@/pages/homeMarkup';
import { loadLottie, type LottieAnimation } from '@/host/lottie';
import '@/styles/home.css';

const ANDROID_ID_PREFIX = 'com.shanbay.sentence:id/';

const NEXT_TURN_FAILURE = {
  0: '\u518d\u5b66\u4e00\u7ec4',
  1: '\u8865\u5145\u590d\u4e60',
} as const;

function element(root: HTMLElement, suffix: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-android-id="${ANDROID_ID_PREFIX}${suffix}"]`);
}

function elements(root: HTMLElement, suffix: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(`[data-android-id="${ANDROID_ID_PREFIX}${suffix}"]`));
}

function setText(root: HTMLElement, suffix: string, value: string): void {
  for (const node of elements(root, suffix)) node.textContent = value;
}

function setPageText(root: HTMLElement, pageSelector: string, suffix: string, value: string): void {
  root.querySelectorAll<HTMLElement>(`${pageSelector} [data-android-id="${ANDROID_ID_PREFIX}${suffix}"]`)
    .forEach((node) => { node.textContent = value; });
}

function statusNumber(statuses: LearningStatuses, key: keyof LearningStatuses): number {
  const value = Number(statuses[key]);
  return Number.isFinite(value) ? value : 0;
}

function applyOverview(root: HTMLElement, data: HomeOverview): void {
  const { checkin, continuous, currentBook, notebook, unread, collectionStatus, statuses } = data;
  setText(root, 'tv_check_days_count', String(checkin?.checkin_days_num ?? ''));
  setText(root, 'tv_check_days', String(continuous?.continuous_checkin_days ?? ''));

  const book = currentBook?.materialbook;
  const learned = Number(currentBook?.finished_count || currentBook?.finish_count || 0);
  const total = Number(book?.total_count || currentBook?.total_count || 0);
  setPageText(root, '.study-page--words', 'tv_book_name', book?.name || '--');
  if (total > 0) {
    setPageText(root, '.study-page--words', 'tv_progress_count', `${learned}/${total} \u8bcd`);
    const percent = Math.max(0, Math.min(100, learned / total * 100));
    setPageText(root, '.study-page--words', 'tv_progress_percent', `\u5df2\u5b66${percent.toFixed(1)}%`);
    const bar = root.querySelector<HTMLElement>('.study-page--words .book-progress > span');
    if (bar) bar.style.width = `${percent}%`;
  } else {
    setPageText(root, '.study-page--words', 'tv_progress_count', '--');
    setPageText(root, '.study-page--words', 'tv_progress_percent', '--');
  }

  const remainingTimes = statusNumber(statuses, 'remaining_count');
  const residue = root.querySelector<HTMLElement>('#tv_residue_times');
  if (residue) residue.textContent = `\u4eca\u65e5\u5269\u4f59\u6b21\u6570\uff1a${remainingTimes}`;
  const isFinished = Boolean(statuses?.is_finished);
  const beforeCheckin = root.querySelector<HTMLElement>('.study-page--words [data-android-id$="container_before_checkin"]');
  const afterCheckin = root.querySelector<HTMLElement>('.study-page--words [data-android-id$="container_after_checkin"]');
  if (beforeCheckin) beforeCheckin.hidden = isFinished;
  if (afterCheckin) afterCheckin.hidden = !isFinished;
  const hasStartedToday = statusNumber(statuses, 'a_finished_count') > 0 || statusNumber(statuses, 'c_finished_count') > 0;
  const continueLabel = root.querySelector<HTMLElement>('#continueStudyLabel');
  if (continueLabel) continueLabel.textContent = hasStartedToday ? '\u7ee7\u7eed\u5b66\u4e60' : '\u5f00\u59cb\u5b66\u4e60';
  const learnMoreEntry = root.querySelector<HTMLElement>('#learnMoreEntry');
  if (learnMoreEntry) learnMoreEntry.hidden = !(isFinished && remainingTimes > 0);
  const learnAction = root.querySelector<HTMLButtonElement>('#container_learn');
  if (learnAction) learnAction.disabled = Number(currentBook?.status) !== 0 || Number(currentBook?.new_count || 0) <= 0;
  const reviewAction = root.querySelector<HTMLButtonElement>('#container_review');
  if (reviewAction) reviewAction.disabled = false;

  const newDone = statusNumber(statuses, 'a_finished_count');
  const reviewDone = statusNumber(statuses, 'c_finished_count');
  const newTarget = statusNumber(statuses, 'a_count');
  const reviewTarget = statusNumber(statuses, 'c_count');
  setPageText(root, '.study-page--words', 'tv_new_count', newTarget || newDone ? `${newDone}/${newTarget || newDone}` : '--');
  setPageText(root, '.study-page--words', 'tv_review_count', reviewTarget || reviewDone ? `${reviewDone}/${reviewTarget || reviewDone}` : '--');

  const notebookBook = notebook?.objects?.[0];
  if (notebookBook) {
    setPageText(root, '.study-page--notebook', 'tv_book_name', notebookBook.book_name || '--');
    setPageText(root, '.study-page--notebook', 'tv_progress_percent', `\u5728\u5b66\u5355\u8bcd ${notebookBook.learned_count ?? 0}`);
    setPageText(root, '.study-page--notebook', 'tv_progress_count', `\u672a\u5b66\u5355\u8bcd ${notebookBook.total_count ?? 0}`);
    const collectionDone = Number(collectionStatus?.cc_finished_count || 0);
    const collectionTotal = Number(collectionStatus?.cc_count || 0);
    if (collectionTotal) setPageText(root, '.study-page--notebook', 'tv_only_review_count', `${collectionDone}/${collectionTotal}`);
  }

  const badge = root.querySelector<HTMLElement>('.notification-badge');
  if (badge) {
    const count = Number(unread?.total || 0);
    badge.hidden = count === 0;
    badge.setAttribute('aria-label', count > 0 ? `${count}\u6761\u672a\u8bfb\u6d88\u606f` : '\u65e0\u672a\u8bfb\u6d88\u606f');
  }
}

export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number>(0);
  const swipeRef = useRef({ startX: 0, startY: 0, tracking: false, captured: false, suppressClick: false });
  const [page, setPage] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);
  const [soupDismissed, setSoupDismissed] = useState(false);
  const [toast, setToast] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const overview = useQuery(homeOverviewQueryOptions);
  const soup = useQuery(homeSoupQueryOptions);

  const showToast = useCallback((message: string) => {
    window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 1800);
  }, []);

  const nextTurn = useMutation({
    mutationFn: ({ mode }: { mode: 0 | 1 }) => {
      const bookId = overview.data?.currentBook?.materialbook_id
        || overview.data?.currentBook?.materialbook?.id
        || '';
      if (!bookId) throw new Error('\u5f53\u524d\u8bcd\u4e66\u4e0d\u53ef\u7528');
      return arrangeNextTurn(bookId, mode);
    },
    onSuccess: async () => {
      setLearnMoreOpen(false);
      await queryClient.invalidateQueries({ queryKey: homeOverviewQueryOptions.queryKey, refetchType: 'active' });
    },
    onError: (error: Error, variables) => {
      showToast(`${NEXT_TURN_FAILURE[variables.mode]}失败：${error.message}`);
    },
  });

  useEffect(() => {
    if (rootRef.current && overview.data) applyOverview(rootRef.current, overview.data);
  }, [overview.data]);

  useEffect(() => {
    if (overview.isError && overview.error instanceof Error) {
      void 0;
    }
  }, [overview.isError, overview.error, showToast]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const view = root.querySelector<HTMLElement>('#homeSoupView');
    const image = root.querySelector<HTMLImageElement>('#homeSoupImage');
    if (!view || !image) return;
    const item = soup.data;
    if (!item?.pic_url || soupDismissed) {
      view.hidden = true;
      image.removeAttribute('src');
      return;
    }
    image.src = item.pic_url;
    image.alt = item.name || '';
    image.dataset.nextUrl = item.next_url || '';
    view.hidden = false;
  }, [soup.data, soupDismissed]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const track = root.querySelector<HTMLElement>('#studyTrack');
    if (track) track.dataset.page = String(page);
    root.querySelectorAll<HTMLElement>('.page-dot').forEach((dot, index) => {
      const active = index === page;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }, [page]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const moreSheet = root.querySelector<HTMLElement>('#moreSheet');
    const learnMoreDialog = root.querySelector<HTMLElement>('#learnMoreDialog');
    if (moreSheet) moreSheet.hidden = !moreOpen;
    if (learnMoreDialog) learnMoreDialog.hidden = !learnMoreOpen;
  }, [moreOpen, learnMoreOpen]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let animation: LottieAnimation | null = null;
    let cancelled = false;
    loadLottie().then((lottie) => {
      if (cancelled) return;
      const container = root.querySelector('#checkinFire');
      if (!container) return;
      animation = lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: '/apk-resources/assets/anim/biz_words_icon_check_days_continuous_fire.json',
        rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
      });
    }).catch(() => {});
    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const viewport = root.querySelector<HTMLElement>('#studyViewport');
    if (!viewport) return;
    const state = swipeRef.current;

    const onPointerDown = (event: PointerEvent) => {
      state.startX = event.clientX;
      state.startY = event.clientY;
      state.tracking = true;
      state.captured = false;
      state.suppressClick = false;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!state.tracking || state.captured) return;
      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;
      if (Math.abs(dx) <= 12 || Math.abs(dx) <= Math.abs(dy)) return;
      state.captured = true;
      state.suppressClick = true;
      viewport.setPointerCapture?.(event.pointerId);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!state.tracking) return;
      state.tracking = false;
      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        setPage((current) => Math.max(0, Math.min(1, current + (dx < 0 ? 1 : -1))));
      }
      if (state.captured && viewport.hasPointerCapture?.(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      if (state.suppressClick) window.setTimeout(() => { state.suppressClick = false; }, 0);
    };
    const onPointerCancel = () => {
      state.tracking = false;
      state.captured = false;
      state.suppressClick = false;
    };

    viewport.addEventListener('pointerdown', onPointerDown);
    viewport.addEventListener('pointermove', onPointerMove);
    viewport.addEventListener('pointerup', onPointerUp);
    viewport.addEventListener('pointercancel', onPointerCancel);
    return () => {
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('pointermove', onPointerMove);
      viewport.removeEventListener('pointerup', onPointerUp);
      viewport.removeEventListener('pointercancel', onPointerCancel);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const navigateLegacy = (legacyPath: string, event: Event) => {
      const resolved = resolveLegacyLocation(legacyPath);
      if (!resolved.internal && !resolved.external) return;
      event.preventDefault();
      event.stopPropagation();
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };

    const onClick = (event: MouseEvent) => {
      if (swipeRef.current.suppressClick) {
        swipeRef.current.suppressClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest('#moreBackdrop') || target.closest('#moreClose')) {
        setMoreOpen(false);
        return;
      }
      if (target.closest('[data-android-id$="iv_home_more"]')) {
        setMoreOpen(true);
        return;
      }
      if (target.closest('[data-android-id$="home_search"]')) {
        navigate('/search');
        return;
      }
      if (target.closest('#learnMoreBackdrop') || target.closest('#iv_close')) {
        setLearnMoreOpen(false);
        return;
      }
      if (target.closest('#learnMoreEntry')) {
        setLearnMoreOpen(true);
        return;
      }
      if (target.closest('#homeAdClose')) {
        setSoupDismissed(true);
        return;
      }
      if (target.closest('#homeSoupImage')) {
        const image = target.closest('#homeSoupImage') as HTMLImageElement;
        const nextUrl = image.dataset.nextUrl;
        if (nextUrl) window.open(nextUrl, '_blank', 'noopener');
        else void 0;
        return;
      }
      const learnAction = target.closest<HTMLButtonElement>('#container_learn');
      if (learnAction) {
        const currentBook = overview.data?.currentBook;
        const nativeLearnGuard = Number(currentBook?.status) === 0 && Number(currentBook?.new_count || 0) > 0;
        if (learnAction.disabled || !nativeLearnGuard || nextTurn.isPending) return;
        nextTurn.mutate({ mode: 0 });
        return;
      }
      const reviewAction = target.closest<HTMLButtonElement>('#container_review');
      if (reviewAction) {
        if (reviewAction.disabled || nextTurn.isPending) return;
        nextTurn.mutate({ mode: 1 });
        return;
      }
      const dot = target.closest<HTMLElement>('.page-dot');
      if (dot) {
        setPage(Number(dot.dataset.pageTarget || 0));
        return;
      }

      const dataHref = target.closest<HTMLElement>('[data-href]');
      if (dataHref?.dataset.href) {
        navigateLegacy(dataHref.dataset.href, event);
        return;
      }
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (anchor && !anchor.target && !anchor.hasAttribute('download')) navigateLegacy(anchor.getAttribute('href') || '', event);
    };

    root.addEventListener('click', onClick, true);
    return () => root.removeEventListener('click', onClick, true);
  }, [navigate, nextTurn, overview.data, showToast]);

  return (
    <div className="spa-home">
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: homeMarkup }} />
      <div className={`toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
