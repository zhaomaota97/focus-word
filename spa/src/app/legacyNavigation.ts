export const LEGACY_SPA_ROUTES: Record<string, string> = {
  'index.html': '/',
  'mine.html': '/mine',
  'book-plan.html': '/book-plan',
  'book.html': '/book',
  'study.html': '/study',
  'search.html': '/search',
  'test-entry.html': '/test-entry',
  'quick-review.html': '/quick-review',
  'word-filter.html': '/word-filter',
  'study-data.html': '/study-data',
  'word-notes.html': '/word-notes',
  'book-store.html': '/book-store',
  'book-task.html': '/book-task',
  'exam-articles.html': '/exam-articles',
  'walkman.html': '/walkman',
  'phrase.html': '/phrase',
  'vocab-size.html': '/vocab-size',
  'word-test.html': '/word-test',
  'notebook.html': '/notebook',
  'cloze.html': '/cloze',
  'easy-review.html': '/easy-review',
  'learning-profile.html': '/learning-profile',
  'message-settings.html': '/message-settings',
  'privacy-settings.html': '/privacy-settings',
  'account-settings.html': '/account-settings',
  'timezone-settings.html': '/timezone-settings',
  'night-mode.html': '/night-mode',
  'book-detail.html': '/book-detail',
  'book-tag.html': '/book-tag',
  'add-word.html': '/add-word',
  'wrongbook.html': '/wrongbook',
  'upload-result.html': '/upload-result',
  'primary-smart-book.html': '/primary-smart-book',
  'my-wordbook.html': '/my-wordbook',
  'book-task-v3.html': '/book-task-v3',
  'settings-subpage.html': '/settings-subpage',
  'phrase-learning.html': '/phrase-learning',
  'phrase-training.html': '/phrase-training',
  'phrase-learning-task.html': '/phrase-learning-task',
  'about-shanbay.html': '/about-shanbay',
  'account-destroy-confirm.html': '/account-destroy-confirm',
  'account-destroy-tips.html': '/account-destroy-tips',
  'account-destroy-web.html': '/account-destroy-web',
  'applet-content-order.html': '/applet-content-order',
  'recommend-question.html': '/recommend-question',
  'phone-confirm.html': '/phone-confirm',
  'phone-verify.html': '/phone-verify',
  'phone-verify-v2.html': '/phone-verify-v2',
  'phone-bind.html': '/phone-bind',
  'phone-change.html': '/phone-change',
  'network-tools.html': '/network-tools',
  'password-set.html': '/password-set',
  'vocab-size-result.html': '/vocab-size-result',
  'writing-correction.html': '/writing-correction',
  'social-bind.html': '/social-bind',
  'social-unbind.html': '/social-unbind',
  'social-unbind-error.html': '/social-unbind-error',
  'username-set.html': '/username-set',
  'teenager-lock.html': '/teenager-lock',
  'young-home.html': '/young-home',
  'walkman-report-error.html': '/walkman-report-error',
  'about.html': '/about',
  'static-home-variants.html': '/static-home-variants',
  'listening.html': '/listening',
  'reading.html': '/reading',
  'speaking.html': '/speaking',
  'cloze-error.html': '/cloze-error',
  'cloze-generated.html': '/cloze-generated',
  'teenager-forget-password.html': '/teenager-forget-password',
  'course.html': '/course',
  'practice.html': '/practice',
  'discover.html': '/discover',
  'notifications.html': '/notifications',
  'settings.html': '/settings',
  'learning-settings.html': '/learning-settings',
  'checkin.html': '/checkin',
  'login.html': '/login',
};

export function resolveLegacyLocation(value: string): { internal?: string; external?: string } {
  if (!value) return {};
  let url: URL;
  try {
    url = new URL(value, globalThis.location.origin);
  } catch {
    return {};
  }
  if (url.origin !== globalThis.location.origin) return { external: url.href };
  if (url.pathname === '/word-next/vocab-quiz/intro' || url.pathname === '/shanbay-web/word-next/vocab-quiz/intro') {
    return { internal: `/webview/vocab-quiz${url.search}${url.hash}` };
  }
  if (url.pathname === '/word-next/vocab-quiz' || url.pathname === '/shanbay-web/word-next/vocab-quiz') {
    return { internal: `/webview/vocab-quiz/quiz${url.search}${url.hash}` };
  }
  if (url.pathname === '/word-next/word-table.dictation' || url.pathname === '/shanbay-web/word-next/word-table.dictation') {
    return { internal: `/webview/dictation${url.search}${url.hash}` };
  }
  const examMatch = url.pathname.match(/^\/shanbay-web\/postgraduate\/camp\/partner\/exam-article-v2\/([^/]+)$/);
  if (examMatch) return { internal: `/webview/exam-article/${examMatch[1]}${url.search}${url.hash}` };
  if (url.pathname === '/shanbay-web/words/app/words-table' || url.pathname === '/words/app/words-table') {
    return { internal: `/webview/words-table${url.search}${url.hash}` };
  }
  const pathname = url.pathname.replace(/^\//, '');
  const internal = LEGACY_SPA_ROUTES[pathname];
  if (internal) return { internal: `${internal}${url.search}${url.hash}` };
  return { external: `${url.pathname}${url.search}${url.hash}` };
}
