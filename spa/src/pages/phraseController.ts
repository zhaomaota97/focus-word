// Generated from the reverse-engineered phrase.js controller. Do not edit by hand.
// @ts-nocheck
import type { QueryClient } from '@tanstack/react-query';
import { createLegacyEnvironment, createLegacyShanbayApi, type LegacyNavigationOptions } from '@/host/legacyPageRuntime';

export interface PhraseControllerOptions extends LegacyNavigationOptions {
  queryClient: QueryClient;
}

export function mountPhraseController(root: HTMLElement, controllerOptions: PhraseControllerOptions): () => void {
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

const API='/shanbay-api';
const refs={icon:document.querySelector('#bookIcon'),name:document.querySelector('#bookName'),units:document.querySelector('#unitProgress'),learned:document.querySelector('#learnedCount'),list:document.querySelector('#phraseList'),toast:document.querySelector('#phraseToast')};
let currentBookId='';
let toastTimer=0;
function showToast(message){clearTimeout(toastTimer);refs.toast.textContent=message;refs.toast.classList.add('is-visible');toastTimer=setTimeout(()=>refs.toast.classList.remove('is-visible'),1800);}
async function getJson(url){const r=await fetch(url,{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error(d.msg||d.message||`HTTP ${r.status}`);return d;}
async function loadBook(){const data=await getJson(`${API}/wordslearning/phrase/user_books/current`);const book=data.phrase_book||{};currentBookId=book.id||data.phrase_book_id||'';refs.icon.src='/apk-resources/res/drawable-xxhdpi/biz_words_icon_home_phrase.png';refs.name.textContent=book.name||'考研高频核心短语';refs.units.textContent=`3 / ${(book.unit_ids||[]).length}`;refs.learned.textContent=String(data.finished_count||0);return currentBookId;}
async function loadRecommendations(){const data=await getJson(`${API}/apollo/phrase/user_phrase_words`);const words=data.user_phrase_words||[];refs.list.innerHTML=words.slice(0,3).map(item=>`<article class="phrase-item"><h3>${item.content}<span>${(item.tags||[]).includes('今日已背')?'今日已背':(item.tags||[])[0]||''}</span></h3><div class="phrase-links">${(item.phrases||[]).slice(0,5).map(phrase=>`<button type="button">${phrase.content}</button>`).join('')}</div></article>`).join('');refs.list.querySelectorAll('.phrase-links button').forEach(button=>button.addEventListener('click',()=>{const phrase=button.textContent;void 0;}));}
document.querySelector('#startLearning').addEventListener('click',()=>{location.href=`./phrase-learning.html?book=${encodeURIComponent(currentBookId)}`;});
(async()=>{try{await loadBook();await loadRecommendations();}catch(error){void 0;}})();

  return () => {
    environment.cleanup();
  };
}
