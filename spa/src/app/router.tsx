import { createBrowserRouter, redirect } from 'react-router-dom';
import { sessionQueryOptions } from '@/auth/authApi';
import { homeOverviewQueryOptions, homeSoupQueryOptions } from '@/api/shanbayApi';
import { prefetchBookPlan } from '@/api/bookPlanPrefetch';
import { prefetchMine } from '@/api/minePrefetch';
import { queryClient } from '@/app/queryClient';

const configuredBase = import.meta.env.BASE_URL.replace(/\/$/, '');
const basename = configuredBase || undefined;

async function requireSession({ request }: { request: Request }) {
  const session = await queryClient.ensureQueryData(sessionQueryOptions);
  if (!session.authenticated) {
    const url = new URL(request.url);
    const returnTo = `${url.pathname}${url.search}`;
    throw redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  }
  return session;
}

function HydrateFallback() {
  return <div className="spa-app spa-page"><div className="spa-page__body">正在加载…</div></div>;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    lazy: async () => ({ Component: (await import('@/pages/LoginPage')).LoginPage }),
  },
  {
    path: '/',
    loader: requireSession,
    HydrateFallback,
    lazy: async () => ({ Component: (await import('@/app/AppShell')).AppShell }),
    children: [
      {
        index: true,
        loader: async () => {
          await queryClient.fetchQuery(homeOverviewQueryOptions);
          void queryClient.prefetchQuery(homeSoupQueryOptions);
          return null;
        },
        lazy: async () => ({ Component: (await import('@/pages/HomePage')).HomePage }),
      },
      { path: 'checkin', lazy: async () => ({ Component: (await import('@/pages/CheckinPage')).CheckinPage }) },
      { path: 'settings', lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }) },
      { path: 'learning-settings', lazy: async () => ({ Component: (await import('@/pages/LearningSettingsPage')).LearningSettingsPage }) },
      { path: 'notifications', lazy: async () => ({ Component: (await import('@/pages/NotificationsPage')).NotificationsPage }) },
      { path: 'search', lazy: async () => ({ Component: (await import('@/pages/SearchPage')).SearchPage }) },
      { path: 'study', lazy: async () => ({ Component: (await import('@/pages/StudyPage')).StudyPage }) },
      { path: 'study/word-issue', lazy: async () => ({ Component: (await import('@/pages/WordIssuePage')).WordIssuePage }) },
      { path: 'book', lazy: async () => ({ Component: (await import('@/pages/BookPage')).BookPage }) },
      { path: 'test-entry', lazy: async () => ({ Component: (await import('@/pages/TestEntryPage')).TestEntryPage }) },
      { path: 'quick-review', lazy: async () => ({ Component: (await import('@/pages/QuickReviewPage')).QuickReviewPage }) },
      { path: 'word-filter', lazy: async () => ({ Component: (await import('@/pages/WordFilterPage')).WordFilterPage }) },
      { path: 'study-data', lazy: async () => ({ Component: (await import('@/pages/StudyDataPage')).StudyDataPage }) },
      { path: 'word-notes', lazy: async () => ({ Component: (await import('@/pages/WordNotesPage')).WordNotesPage }) },
      { path: 'book-store', lazy: async () => ({ Component: (await import('@/pages/BookStorePage')).BookStorePage }) },
      { path: 'book-task', lazy: async () => ({ Component: (await import('@/pages/BookTaskPage')).BookTaskPage }) },
      { path: 'exam-articles', lazy: async () => ({ Component: (await import('@/pages/ExamArticlesPage')).ExamArticlesPage }) },
      { path: 'walkman', lazy: async () => ({ Component: (await import('@/pages/WalkmanPage')).WalkmanPage }) },
      { path: 'phrase', lazy: async () => ({ Component: (await import('@/pages/PhrasePage')).PhrasePage }) },
      { path: 'vocab-size', lazy: async () => ({ Component: (await import('@/pages/BundledWebviewPage')).BundledWebviewPage }) },
      { path: 'word-test', lazy: async () => ({ Component: (await import('@/pages/WordTestPage')).WordTestPage }) },
      { path: 'notebook', lazy: async () => ({ Component: (await import('@/pages/NotebookPage')).NotebookPage }) },
      { path: 'cloze', lazy: async () => ({ Component: (await import('@/pages/ClozePage')).ClozePage }) },
      { path: 'easy-review', lazy: async () => ({ Component: (await import('@/pages/EasyReviewPage')).EasyReviewPage }) },
      { path: 'easy-review/sentence', lazy: async () => ({ Component: (await import('@/pages/SentenceReviewPage')).SentenceReviewPage }) },
      { path: 'easy-review/film', lazy: async () => ({ Component: (await import('@/pages/FilmReviewPage')).FilmReviewPage }) },
      { path: 'learning-profile', lazy: async () => ({ Component: (await import('@/pages/LearningProfilePage')).LearningProfilePage }) },
      { path: 'message-settings', lazy: async () => ({ Component: (await import('@/pages/MessageSettingsPage')).MessageSettingsPage }) },
      { path: 'privacy-settings', lazy: async () => ({ Component: (await import('@/pages/PrivacySettingsPage')).PrivacySettingsPage }) },
      { path: 'account-settings', lazy: async () => ({ Component: (await import('@/pages/AccountSettingsPage')).AccountSettingsPage }) },
      { path: 'timezone-settings', lazy: async () => ({ Component: (await import('@/pages/TimezoneSettingsPage')).TimezoneSettingsPage }) },
      { path: 'night-mode', lazy: async () => ({ Component: (await import('@/pages/NightModePage')).NightModePage }) },
      { path: 'book-detail', lazy: async () => ({ Component: (await import('@/pages/BookDetailPage')).BookDetailPage }) },
      { path: 'book-tag', lazy: async () => ({ Component: (await import('@/pages/BookTagPage')).BookTagPage }) },
      { path: 'add-word', lazy: async () => ({ Component: (await import('@/pages/AddWordPage')).AddWordPage }) },
      { path: 'wrongbook', lazy: async () => ({ Component: (await import('@/pages/WrongbookPage')).WrongbookPage }) },
      { path: 'upload-result', lazy: async () => ({ Component: (await import('@/pages/UploadResultPage')).UploadResultPage }) },
      { path: 'primary-smart-book', lazy: async () => ({ Component: (await import('@/pages/PrimarySmartBookPage')).PrimarySmartBookPage }) },
      { path: 'my-wordbook', lazy: async () => ({ Component: (await import('@/pages/MyWordbookPage')).MyWordbookPage }) },
      { path: 'book-task-v3', lazy: async () => ({ Component: (await import('@/pages/BookTaskV3Page')).BookTaskV3Page }) },
      { path: 'settings-subpage', lazy: async () => ({ Component: (await import('@/pages/SettingsSubpagePage')).SettingsSubpagePage }) },
      { path: 'phrase-learning', lazy: async () => ({ Component: (await import('@/pages/PhraseLearningPage')).PhraseLearningPage }) },
      { path: 'phrase-training', lazy: async () => ({ Component: (await import('@/pages/PhraseTrainingPage')).PhraseTrainingPage }) },
      { path: 'phrase-learning-task', lazy: async () => ({ Component: (await import('@/pages/PhraseLearningTaskPage')).PhraseLearningTaskPage }) },
      { path: 'about-shanbay', lazy: async () => ({ Component: (await import('@/pages/AboutShanbayPage')).AboutShanbayPage }) },
      { path: 'account-destroy-confirm', lazy: async () => ({ Component: (await import('@/pages/AccountDestroyConfirmPage')).AccountDestroyConfirmPage }) },
      { path: 'account-destroy-tips', lazy: async () => ({ Component: (await import('@/pages/AccountDestroyTipsPage')).AccountDestroyTipsPage }) },
      { path: 'account-destroy-web', lazy: async () => ({ Component: (await import('@/pages/AccountDestroyWebPage')).AccountDestroyWebPage }) },
      { path: 'applet-content-order', lazy: async () => ({ Component: (await import('@/pages/AppletContentOrderPage')).AppletContentOrderPage }) },
      { path: 'recommend-question', lazy: async () => ({ Component: (await import('@/pages/RecommendQuestionPage')).RecommendQuestionPage }) },
      { path: 'phone-confirm', lazy: async () => ({ Component: (await import('@/pages/PhoneConfirmPage')).PhoneConfirmPage }) },
      { path: 'phone-verify', lazy: async () => ({ Component: (await import('@/pages/PhoneVerifyPage')).PhoneVerifyPage }) },
      { path: 'phone-verify-v2', lazy: async () => ({ Component: (await import('@/pages/PhoneVerifyV2Page')).PhoneVerifyV2Page }) },
      { path: 'phone-bind', lazy: async () => ({ Component: (await import('@/pages/PhoneBindPage')).PhoneBindPage }) },
      { path: 'phone-change', lazy: async () => ({ Component: (await import('@/pages/PhoneChangePage')).PhoneChangePage }) },
      { path: 'network-tools', lazy: async () => ({ Component: (await import('@/pages/NetworkToolsPage')).NetworkToolsPage }) },
      { path: 'password-set', lazy: async () => ({ Component: (await import('@/pages/PasswordSetPage')).PasswordSetPage }) },
      { path: 'vocab-size-result', lazy: async () => ({ Component: (await import('@/pages/VocabSizeResultPage')).VocabSizeResultPage }) },
      { path: 'writing-correction', lazy: async () => ({ Component: (await import('@/pages/WritingCorrectionPage')).WritingCorrectionPage }) },
      { path: 'social-bind', lazy: async () => ({ Component: (await import('@/pages/SocialBindPage')).SocialBindPage }) },
      { path: 'social-unbind', lazy: async () => ({ Component: (await import('@/pages/SocialUnbindPage')).SocialUnbindPage }) },
      { path: 'social-unbind-error', lazy: async () => ({ Component: (await import('@/pages/SocialUnbindErrorPage')).SocialUnbindErrorPage }) },
      { path: 'username-set', lazy: async () => ({ Component: (await import('@/pages/UsernameSetPage')).UsernameSetPage }) },
      { path: 'teenager-lock', lazy: async () => ({ Component: (await import('@/pages/TeenagerLockPage')).TeenagerLockPage }) },
      { path: 'young-home', lazy: async () => ({ Component: (await import('@/pages/YoungHomePage')).YoungHomePage }) },
      { path: 'walkman-report-error', lazy: async () => ({ Component: (await import('@/pages/WalkmanReportErrorPage')).WalkmanReportErrorPage }) },
      { path: 'about', lazy: async () => ({ Component: (await import('@/pages/AboutPage')).AboutPage }) },
      { path: 'listening', lazy: async () => ({ Component: (await import('@/pages/ListeningPage')).ListeningPage }) },
      { path: 'reading', lazy: async () => ({ Component: (await import('@/pages/ReadingPage')).ReadingPage }) },
      { path: 'speaking', lazy: async () => ({ Component: (await import('@/pages/SpeakingPage')).SpeakingPage }) },
      { path: 'cloze-error', lazy: async () => ({ Component: (await import('@/pages/ClozeErrorPage')).ClozeErrorPage }) },
      { path: 'cloze-generated', lazy: async () => ({ Component: (await import('@/pages/ClozeGeneratedPage')).ClozeGeneratedPage }) },
      { path: 'teenager-forget-password', lazy: async () => ({ Component: (await import('@/pages/TeenagerForgetPasswordPage')).TeenagerForgetPasswordPage }) },
      { path: 'webview/vocab-quiz', lazy: async () => ({ Component: (await import('@/pages/BundledWebviewPage')).BundledWebviewPage }) },
      { path: 'webview/vocab-quiz/quiz', lazy: async () => ({ Component: (await import('@/pages/BundledWebviewPage')).BundledWebviewPage }) },
      { path: 'webview/dictation', lazy: async () => ({ Component: (await import('@/pages/BundledWebviewPage')).BundledWebviewPage }) },
      { path: 'webview/exam-article/:articleId', lazy: async () => ({ Component: (await import('@/pages/BundledWebviewPage')).BundledWebviewPage }) },
      { path: 'webview/words-table', lazy: async () => ({ Component: (await import('@/pages/BundledWebviewPage')).BundledWebviewPage }) },
      { path: 'course', lazy: async () => ({ Component: (await import('@/pages/CoursePage')).CoursePage }) },
      { path: 'practice', lazy: async () => ({ Component: (await import('@/pages/PracticePage')).PracticePage }) },
      { path: 'discover', lazy: async () => ({ Component: (await import('@/pages/DiscoverPage')).DiscoverPage }) },
      {
        path: 'book-plan',
        loader: ({ request }) => prefetchBookPlan(queryClient, new URL(request.url).search),
        lazy: async () => ({ Component: (await import('@/pages/BookPlanPage')).BookPlanPage }),
      },
      {
        path: 'mine',
        loader: () => prefetchMine(queryClient),
        lazy: async () => ({ Component: (await import('@/pages/MinePage')).MinePage }),
      },
    ],
  },
  { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }) },
], { basename });
