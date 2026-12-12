import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '@/api/client';
import '@/styles/filmReview.css';

type FilmExample = { id?: string; content_en?: string; content_cn?: string; source?: string; audio_us_url?: string; audio_uk_url?: string; };
type FilmCard = { vocabId: string; word: string; senses: any[]; sound: any; labels: string[]; examples: FilmExample[] };
const TEXT = { title: '\u8f7b\u677e\u56de\u987e', tip: '\u770b\u770b\u4eca\u5929\u5b66\u7684\u5355\u8bcd\u5728\u5f71\u89c6\u5267\u4e2d\u7684\u4f7f\u7528\uff0c\u518d\u5de9\u56fa\u4e00\u4e0b\u5427\uff01', report: '\u4e3e\u62a5', reportOk: '\u4e3e\u62a5\u6210\u529f', prev: '\u4e0a\u4e00\u9875', swipe: '\u4e0a\u6ed1\u53ef\u67e5\u770b\u4e0b\u4e00\u6761', end: '\u4eca\u5929\u7684\u5f71\u89c6\u4f8b\u53e5\u5355\u8bcd\u56de\u987e\u7ed3\u675f\u5566\n\u4e0a\u6ed1\u53ef\u4ee5\u518d\u770b\u4e00\u904d\u5662\uff5e', missing: '\u554a\u5662\uff01\u6ca1\u6709\u5728\u5f71\u89c6\u4f8b\u53e5\u5e93\u4e2d\n\u627e\u5230\u4eca\u5929\u5b66\u4e60\u7684\u5355\u8bcd', note: '\u76ee\u524d\u5c0f\u7f16\u6b63\u5728\u52a0\u7d27\u5ba1\u6838\u5b8c\u5584\u5f71\u89c6\u4f8b\u53e5\n\u8d44\u6e90\u5e93\uff0c\u4e4b\u540e\u4f1a\u8986\u76d6\u66f4\u591a\u7684\u5355\u8bcd\u54e6\uff5e', statement: '\u58f0\u660e\uff1a\u6240\u6709\u4f8b\u53e5\u8d44\u6e90\u5747\u6765\u81ea\u5927\u9646\u5730\u533a\u8bb8\u53ef\u53d1\u884c\u7684\u5f15\u8fdb\u5883\u5916\u5f71\u89c6\u5267\uff0c\u5982\u4f60\u611f\u5230\u7591\u60d1\u6216\u4e0d\u9002\uff0c\u53ef\u70b9\u51fb\u4e3e\u62a5\u6309\u94ae' };
function stripMarkup(value: unknown) { return String(value || '').replace(/<\/?vocab>/g, '').replace(/<[^>]+>/g, '').trim(); }
function firstString(...values: any[]) { for (const value of values) { if (Array.isArray(value) && value.find(Boolean)) return value.find(Boolean); if (typeof value === 'string' && value) return value; } return ''; }
function play(url: string) { if (!url) return; new Audio(url).play().catch(() => undefined); }
function collectFilmCards(items: any[], vocabObjects: any[], filmObjects: any[]): FilmCard[] { return items.map((item) => { const id = item.item_id || item.itemId; const vocab = vocabObjects.find((entry) => (entry.id || entry.vocabulary_id) === id) || {}; const film = filmObjects.find((entry) => (entry.vocab_id || entry.vocabId) === id) || {}; return { vocabId: id, word: vocab.word || id, senses: vocab.senses || [], sound: vocab.sound || {}, labels: item.labels || [], examples: film.film_examples || [] }; }); }

export function FilmReviewPage() {
  const navigate = useNavigate();
  const [cards, setCards] = useState<FilmCard[]>([]);
  const [index, setIndex] = useState(0);
  const [pageStart, setPageStart] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const touchStart = useRef(0);
  const toastTimer = useRef(0);
  const showToast = (message: string) => { setToast(message); clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 1800); };
  useEffect(() => { let cancelled = false; (async () => { try { const current: any = await apiRequest('/shanbay-api/wordsapp/user_material_books/current'); const bookId = current.materialbook_id || current.materialbook?.id || ''; const review: any = await apiRequest(`/shanbay-api/wordsapp/easy_review/items?material_book_id=${encodeURIComponent(bookId)}`); const items = review.items || []; const ids = items.map((item: any) => item.item_id).filter(Boolean); if (!ids.length) { if (!cancelled) setCards([]); return; } const joined = ids.join(','); const [vocab, films] = await Promise.all([apiRequest<any>(`/shanbay-api/abc/words/vocabularies?vocabulary_ids=${encodeURIComponent(joined)}&aggs=ai_explanation`), apiRequest<any>(`/shanbay-api/wordsapp/vocab/film_examples?vocab_ids=${encodeURIComponent(joined)}`)]); if (!cancelled) setCards(collectFilmCards(items, vocab.objects || [], films.objects || [])); } catch (error: any) { if (!cancelled) void 0; } finally { if (!cancelled) setLoading(false); } })(); return () => { cancelled = true; clearTimeout(toastTimer.current); }; }, []);
  const current = cards[index];
  const wordAudio = current ? firstString(current.sound?.audio_us_urls, current.sound?.audio_uk_urls, current.sound?.audio_us_url, current.sound?.audio_uk_url) : '';
  const report = async () => { if (!current) return; try { await apiRequest('/shanbay-api/wordsapp/words/film_example/feedback', { method: 'POST', body: JSON.stringify({ vocab_id: current.vocabId, reason: 'film_review' }) }); showToast(TEXT.reportOk); } catch {} };
  const advance = () => { if (!cards.length) return; setIndex((value) => (value + 1) % cards.length); };
  const backPage = () => { const next = Math.max(0, pageStart - 10); setPageStart(next); setIndex(next); };
  if (loading) return <main className="film-review-app"><div className="film-loading">{TEXT.tip}</div></main>;
  return <main className="film-review-app" data-runtime-activity="FilmEasyReviewActivityV2" data-layout-evidence="/apk-resources/res/layout/biz_words_activity_film_easy_review.xml" data-android-id="com.shanbay.sentence:id/action_bar_root">
    <header className="film-toolbar" data-android-id="com.shanbay.sentence:id/toolbar_film_easy_review"><button data-host-control="native-toolbar-back" data-native-action="back" onClick={() => navigate('/easy-review')} aria-label="\u8fd4\u56de"><img src="/apk-resources/res/drawable-xxhdpi/biz_wg_icon_toolbar_back.png" alt=""/></button><h1>{TEXT.title}</h1><span/></header>
    <img className="film-tip" src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_film_easy_review_tip.webp" alt={TEXT.tip}/>
    {pageStart > 0 && <button className="film-prev-page" data-android-id="com.shanbay.sentence:id/tv_film_review_prev_page" onClick={backPage}>{TEXT.prev}</button>}
    <div className="film-card-stack" data-android-id="com.shanbay.sentence:id/view_film_review_cards" onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientY || 0; }} onTouchEnd={(event) => { const end = event.changedTouches[0]?.clientY || 0; if (touchStart.current - end > 50) advance(); }}>
      {current ? <article className="film-card" data-card-type="content" data-android-id="com.shanbay.sentence:id/layout_film_review_content">
        <div className="film-label-row" data-android-id="com.shanbay.sentence:id/tv_film_review_label_1">{current.labels[0] && <span>{current.labels[0]}</span>}{current.labels[1] && <span>{current.labels[1]}</span>}<button data-android-id="com.shanbay.sentence:id/tv_film_review_report" onClick={report}>{TEXT.report}</button></div>
        <div className="film-word-row" data-android-id="com.shanbay.sentence:id/container_film_review_vocab"><strong data-android-id="com.shanbay.sentence:id/tv_film_review_vocab">{current.word}</strong><button data-android-id="com.shanbay.sentence:id/iv_film_review_vocab_audio" onClick={() => play(wordAudio)} aria-label="\u5355\u8bcd\u53d1\u97f3"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_sound_brown_2.webp" alt=""/></button></div>
        <p className="film-sense" data-android-id="com.shanbay.sentence:id/tv_film_review_vocab_sense">{current.senses.slice(0, 2).map((sense) => `${sense.pos || ''}${sense.definition_cn || ''}`).join('; ')}</p>
        <div className="film-examples" data-android-id="com.shanbay.sentence:id/rv_film_easy_review_examples">{current.examples.length ? current.examples.map((example) => { const audio = firstString(example.audio_us_url, example.audio_uk_url); return <button key={example.id || example.content_en} className="film-example" data-android-id="com.shanbay.sentence:id/layout_film_review_content" onClick={() => play(audio)}><p data-android-id="com.shanbay.sentence:id/tv_film_review_example_en">{stripMarkup(example.content_en)}</p><p className="film-example-cn" data-android-id="com.shanbay.sentence:id/tv_film_review_example_cn">{stripMarkup(example.content_cn)}</p><small data-android-id="com.shanbay.sentence:id/tv_film_review_example_source">—— {example.source || ''}</small></button>; }) : <div className="film-empty">{TEXT.missing}</div>}</div>
        <img className="film-swipe-arrow" src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_arrow_brown.webp" alt={TEXT.swipe}/>
      </article> : <article className="film-card film-end-card" data-android-id="com.shanbay.sentence:id/layout_film_review_end"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_film_easy_review_empty.webp" alt=""/><p>{TEXT.missing}</p><div>{TEXT.note}</div><img className="film-swipe-arrow" src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_arrow_brown.webp" alt={TEXT.swipe}/></article>}
    </div>
    <div className="film-statement" data-android-id="com.shanbay.sentence:id/tv_film_review_statement">{TEXT.statement}</div>
    <div className={`review-toast ${toast ? 'is-visible' : ''}`} role="status">{toast}</div>
  </main>;
}
