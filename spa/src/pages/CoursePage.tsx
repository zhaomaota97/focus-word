import { BookStorePage } from '@/pages/BookStorePage';

export function CoursePage() {
  return (
    <div data-layout-evidence="res/layout/biz_words_book_activity_store.xml | runtime-evidence/webview-snapshots/rendered-course-latest.html" style={{ display: 'contents' }}>
      <BookStorePage pokedexMode />
    </div>
  );
}
