import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '@/api/client';
import '@/styles/sentenceReview.css';

type ReviewItem = { learning_days?: number; vocab_id?: string; vocab_with_senses?: any; example?: any; ext_example?: any; original_example?: any; };
const TEXT = {
  title: '\u4f8b\u53e5\u56de\u987e\uff1a', tip: '\u8fd9\u4e9b\u5355\u8bcd\u5df2\u5728\u9057\u5fd8\u7684\u8fb9\u7f18\uff0c\u63a8\u8350\u4f60\u56de\u987e\u4f8b\u53e5\u53ca\u65f6\u5de9\u56fa\uff01', today: '\u4eca\u65e5', daysAgo: '\u5929\u524d', restudy: '\u91cd\u5b66', restudied: '已重置', undo: '\u64a4\u9500', viewMeaning: '\u67e5\u770b\u4e2d\u6587\u91ca\u4e49', next: '\u4e0b\u4e00\u4e2a', finish: '\u5b8c\u6210', empty: '你已经完成了当天的学习任务，点击可跳过并打卡。'
};
function firstString(...values: any[]) { for (const value of values) { if (Array.isArray(value) && value.find(Boolean)) return value.find(Boolean); if (typeof value === 'string' && value) return value; } return ''; }
function stripMarkup(value: unknown) { return String(value || '').replace(/<\/?vocab>/g, '').replace(/<[^>]+>/g, '').trim(); }
function wordAudio(vocab: any) { return firstString(vocab?.sound?.audio_us_urls, vocab?.sound?.audio_uk_urls, vocab?.sound?.audio_us_url, vocab?.sound?.audio_uk_url); }
function exampleAudio(example: any) { return firstString(example?.audio_us_urls, example?.audio_uk_urls, example?.audios?.us?.url, example?.audios?.uk?.url); }

export function SentenceReviewPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [restudy, setRestudy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [bookId, setBookId] = useState('');
  const resultRef = useRef<Array<{ vocab_id: string; status: number }>>([]);
  const toastTimer = useRef<number>(0);
  const item = items[index];
  const vocab = item?.vocab_with_senses || {};
  const ext = item?.ext_example?.examples?.[0];
  const regular = item?.example?.examples?.[0];
  const original = item?.original_example?.original_examples?.[0];
  const chosen = original || ext || regular || {};
  const sources = useMemo(() => ({ word: wordAudio(vocab), example: exampleAudio(chosen) || exampleAudio(regular) || exampleAudio(ext) }), [vocab, chosen, regular, ext]);
  const showToast = (message: string) => { setToast(message); clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 1800); };
  const play = (url: string) => { if (!url) return; new Audio(url).play().catch(() => undefined); };
  useEffect(() => { let cancelled = false; (async () => { try { const current: any = await apiRequest('/shanbay-api/wordsapp/user_material_books/current'); const id = current.materialbook_id || current.materialbook?.id || ''; if (!id) throw new Error('current material book id missing'); const payload: any = await apiRequest(`/shanbay-api/wordsapp/sentence_review/items?material_book_id=${encodeURIComponent(id)}`); if (cancelled) return; setBookId(id); setItems(payload.objects || []); } catch (error: any) { if (!cancelled) setItems([]); } finally { if (!cancelled) setLoading(false); } })(); return () => { cancelled = true; clearTimeout(toastTimer.current); }; }, []);
  const persist = async (result = resultRef.current) => { if (!bookId) return; await apiRequest('/shanbay-api/wordsapp/sentence_review/items', { method: 'POST', body: JSON.stringify({ date: new Date().toISOString().slice(0, 10), material_book_id: bookId, result }) }).catch(() => undefined); };
  const next = async () => { if (!item) return; if (!revealed) { setRevealed(true); return; } const vocabId = item.vocab_id || vocab.id || ''; resultRef.current[index] = { vocab_id: vocabId, status: restudy ? 2 : 1 }; if (index < items.length - 1) { void persist(); setIndex(index + 1); setRevealed(false); setRestudy(false); return; } await persist(); navigate('/easy-review', { replace: true }); };
  if (loading) return <main className="sentence-review-app" aria-busy="true" />;
  if (!item) return <main className="sentence-review-app"><header className="review-toolbar"><button data-host-control="native-toolbar-back" data-native-action="back" onClick={() => navigate('/easy-review')} aria-label="\u8fd4\u56de"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_back_v2.png" alt=""/></button><h1/></header><div className="review-empty">{TEXT.empty}</div></main>;
  const days = Number(item.learning_days || 0); const sense = vocab.senses?.[0] || {};
  return <main className="sentence-review-app" data-runtime-activity="SentenceEasyReviewActivityV2" data-layout-evidence="/apk-resources/res/layout/biz_words_activity_sentence_easy_review_v2.xml" data-android-id="com.shanbay.sentence:id/ll_wrapper">
    <header className="review-toolbar" data-android-id="com.shanbay.sentence:id/toolbar_white"><button data-host-control="native-toolbar-back" data-native-action="back" onClick={() => navigate('/easy-review')} aria-label="\u8fd4\u56de"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_back_v2.png" alt=""/></button><h1/></header>
    <div className="sentence-progress" data-android-id="com.shanbay.sentence:id/layout_progress"><span data-android-id="com.shanbay.sentence:id/tv_title">{TEXT.title}</span><strong data-android-id="com.shanbay.sentence:id/tv_progress">{index} / {items.length}</strong></div>
    <img className="sentence-tip" src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_sentence_easy_review_tip_v2.png" alt={TEXT.tip}/>
    <section className="sentence-card">
      <div className="sentence-word-row"><strong data-android-id="com.shanbay.sentence:id/tv_word">{vocab.word || item.vocab_id}</strong>{!revealed && <em data-android-id="com.shanbay.sentence:id/tv_days">{days === 0 ? TEXT.today : `${days}${TEXT.daysAgo}`}</em>}{revealed && !restudy && <button data-android-id="com.shanbay.sentence:id/tv_restudy" className="restudy-chip" onClick={() => setRestudy(true)}>{TEXT.restudy}</button>}{revealed && restudy && <button data-android-id="com.shanbay.sentence:id/tv_restudy_selected" className="restudy-selected" onClick={() => setRestudy(false)}>{TEXT.restudied} ? {TEXT.undo}</button>}</div>
      <div className="sentence-phonetic"><span data-android-id="com.shanbay.sentence:id/tv_phonetic_symbol">/{vocab.sound?.ipa_us || vocab.sound?.ipa_uk || ''}/</span><button data-android-id="com.shanbay.sentence:id/iv_vocab_audio" onClick={() => play(sources.word)} aria-label="\u5355\u8bcd\u53d1\u97f3"><img src="/apk-resources/res/drawable-xxhdpi/biz_words_icon_audio_v2.png" alt=""/></button></div>
      {revealed && <div className="sentence-sense" data-android-id="com.shanbay.sentence:id/ll_ipa_wapper"><b data-android-id="com.shanbay.sentence:id/tv_part">{sense.pos || ''}</b><span data-android-id="com.shanbay.sentence:id/tv_ipa">{sense.definition_cn || ''}</span></div>}
      <div className="sentence-example" data-android-id="com.shanbay.sentence:id/container_example_en" onClick={() => play(sources.example)}><p data-android-id="com.shanbay.sentence:id/tv_example_en">{stripMarkup(chosen.content_en || chosen.contentEn || '')}</p>{revealed && <p className="example-cn" data-android-id="com.shanbay.sentence:id/tv_example_cn">{stripMarkup(chosen.content_cn || chosen.contentCn || '')}</p>}{revealed && <small data-android-id="com.shanbay.sentence:id/tv_source">{item.example?.source_name || chosen.source_name || ''}</small>}</div>
    </section>
    <button className="sentence-next" data-android-id="com.shanbay.sentence:id/tv_next" onClick={next}>{!revealed ? TEXT.viewMeaning : index === items.length - 1 ? TEXT.finish : TEXT.next}</button>
    <div className={`review-toast ${toast ? 'is-visible' : ''}`} role="status">{toast}</div>
  </main>;
}
