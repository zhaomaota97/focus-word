import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';

export function shanbayApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  return apiRequest<T>(`/shanbay-api/${path.replace(/^\/+/, '')}`, init);
}

export interface CheckinPayload {
  checkin_days_num: number;
  status?: string;
  tasks?: Array<{ name: string; num: number; unit: string; display: boolean; finish_status: string }>;
}

export interface ContinuousCheckinPayload {
  continuous_checkin_days: number;
}

export interface MaterialBook {
  id: string;
  name: string;
  description?: string;
  icon_url?: string;
  total_count?: number;
}

export interface UserMaterialBook {
  id: string;
  materialbook_id: string;
  materialbook?: MaterialBook;
  status: number;
  new_count?: number;
  review_count?: number;
  finished_count?: number;
  finish_count?: number;
  total_count?: number;
}

export interface NotebookBook {
  id: string;
  book_name: string;
  learned_count?: number;
  total_count?: number;
}

export interface NotebookPayload {
  objects?: NotebookBook[];
}

export interface UnreadMessagesPayload {
  total?: number;
}

export interface CollectionLearningStatuses {
  ca_count?: number;
  ca_finished_count?: number;
  cc_count?: number;
  cc_finished_count?: number;
  is_finished?: boolean;
}

export interface LearningStatuses extends CollectionLearningStatuses {
  a_count?: number;
  a_finished_count?: number;
  c_count?: number;
  c_finished_count?: number;
  remaining_count?: number;
  can_init_next_turn?: boolean;
}

export interface SoupItem {
  id?: string;
  name?: string;
  pic_url?: string;
  next_url?: string;
}

export interface SoupPayload {
  objects?: SoupItem[];
}

export interface HomeOverview {
  checkin: CheckinPayload;
  continuous: ContinuousCheckinPayload;
  currentBook: UserMaterialBook;
  notebook: NotebookPayload;
  unread: UnreadMessagesPayload;
  collectionStatus: CollectionLearningStatuses;
  statuses: LearningStatuses;
}

async function fetchHomeOverview(): Promise<HomeOverview> {
  const [checkin, continuous, currentBook, notebook, unread, collectionStatus] = await Promise.all([
    shanbayApi<CheckinPayload>('uc/checkin'),
    shanbayApi<ContinuousCheckinPayload>('wordsutils/continuous_checkin'),
    shanbayApi<UserMaterialBook>('wordsapp/user_material_books/current'),
    shanbayApi<NotebookPayload>('wordscollection/user_words_collection_books'),
    shanbayApi<UnreadMessagesPayload>('announce/notification/unread_messages'),
    shanbayApi<CollectionLearningStatuses>('wordscollection/learning/statuses?book_type=0').catch(() => ({})),
  ]);
  const bookId = currentBook.materialbook_id || currentBook.materialbook?.id;
  const statuses = bookId
    ? await shanbayApi<LearningStatuses>(`wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/statuses`).catch(() => ({}))
    : {};
  return { checkin, continuous, currentBook, notebook, unread, collectionStatus, statuses };
}

export const homeOverviewQueryOptions = queryOptions({
  queryKey: ['home', 'overview'] as const,
  queryFn: fetchHomeOverview,
  staleTime: 15_000,
  gcTime: 10 * 60_000,
});

async function fetchHomeSoup(): Promise<SoupItem | null> {
  const payload = await shanbayApi<SoupPayload>('wordsutils/soups?category=3&mode=1');
  return payload.objects?.[0] ?? null;
}

export const homeSoupQueryOptions = queryOptions({
  queryKey: ['home', 'soup'] as const,
  queryFn: fetchHomeSoup,
  staleTime: 10 * 60_000,
  gcTime: 30 * 60_000,
});

export async function arrangeNextTurn(bookId: string, mode: 0 | 1): Promise<void> {
  const bookPath = `wordsapp/user_material_books/${encodeURIComponent(bookId)}`;
  if (mode === 1) {
    const permission = await shanbayApi<{ is_ok?: boolean }>(`${bookPath}/learning/can_init_next_turn?mode=1`);
    if (!permission?.is_ok) throw new Error('\u672c\u8f6e\u4efb\u52a1\u5c1a\u672a\u5b8c\u6210');
  }
  await shanbayApi(`${bookPath}/learning/next_turn?mode=${mode}`, { method: 'POST' });
}
