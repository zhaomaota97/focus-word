import { useEffect, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { resolveLegacyLocation } from '@/app/legacyNavigation';
import { loadLottie } from '@/host/lottie';
import { bookPlanMarkup } from '@/pages/bookPlanMarkup';
import { mountBookPlanController } from '@/pages/bookPlanController';
import '@/styles/book-plan.css';


const WORD_BOOK_SEGMENTS = `
        <div class="book-segments" data-android-id="com.shanbay.sentence:id/segmented_control">
          <button type="button" class="is-active" id="tabOfficial" data-android-id="com.shanbay.sentence:id/tab_official"><span id="tabOfficialText" data-android-id="com.shanbay.sentence:id/tab_official_text">&#x6247;&#x8D1D;&#x8BCD;&#x4E66;</span></button>
          <button type="button" id="tabCustom" data-android-id="com.shanbay.sentence:id/tab_custom"><span id="tabCustomText" data-android-id="com.shanbay.sentence:id/tab_custom_text">&#x81EA;&#x5B9A;&#x4E49;&#x8BCD;&#x4E66;</span></button>
        </div>`;
const WORD_BOOK_ACTIONS = `
    <div class="book-dialog-backdrop" id="bookActionBackdrop" hidden></div>
    <section class="book-action-sheet" id="bookActionSheet" hidden role="dialog" aria-modal="true" data-layout-evidence="res/layout/biz_words_book_dialog_book_actions.xml">
      <span class="book-action-handle" aria-hidden="true"></span>
      <h2 id="bookActionTitle"></h2>
      <button id="bookActionDelete" type="button" data-android-id="com.shanbay.sentence:id/btn_delete">&#x5220;&#x9664;</button>
      <button id="bookActionEdit" type="button" data-android-id="com.shanbay.sentence:id/btn_edit">&#x7F16;&#x8F91;&#x8BCD;&#x8868;</button>
      <button id="bookActionRename" type="button" data-android-id="com.shanbay.sentence:id/btn_rename">&#x91CD;&#x547D;&#x540D;</button>
      <button id="bookActionShare" type="button" data-android-id="com.shanbay.sentence:id/btn_share">&#x5206;&#x4EAB;</button>
      <button class="is-primary" id="bookActionStudy" type="button" data-android-id="com.shanbay.sentence:id/btn_study">&#x5B66;&#x4E60;&#x6B64;&#x4E66;</button>
      <button class="book-action-cancel" id="bookActionCancel" type="button">&#x53D6;&#x6D88;</button>
    </section>`;
function enhancedBookPlanMarkup(): string {
  return bookPlanMarkup
    .replace('<div class="book-grid-scroll"', `${WORD_BOOK_SEGMENTS}
        <div class="book-grid-scroll"`)
    .replace('</main>', `${WORD_BOOK_ACTIONS}
</main>`);
}

export function BookPlanPage({ pokedexMode = false }: { pokedexMode?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const markup = useMemo(() => enhancedBookPlanMarkup(), []);

  useEffect(() => {
    void loadLottie().catch(() => {});
    const root = rootRef.current;
    if (!root) return;
    const navigateLegacy = (value: string) => {
      const resolved = resolveLegacyLocation(value);
      if (resolved.internal) navigate(resolved.internal);
      else if (resolved.external) window.location.assign(resolved.external);
    };
    return mountBookPlanController(root, {
      navigateInternal: navigate,
      navigateLegacy,
      search: location.search,
      queryClient,
      pokedexMode,
    });
  }, [pokedexMode, queryClient, navigate, location.search, markup]);

  return (
    <div className={`spa-book-plan${pokedexMode ? ' spa-pokedex-book-plan' : ''}`}>
      <div ref={rootRef} className="spa-native-page-host" dangerouslySetInnerHTML={{ __html: markup }} />
    </div>
  );
}
