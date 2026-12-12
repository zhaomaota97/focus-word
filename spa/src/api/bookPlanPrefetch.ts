import type { QueryClient } from '@tanstack/react-query';
import { legacyApiQueryOptions, legacyApiTarget } from '@/host/legacyPageRuntime';

interface CurrentBook {
  status?: number;
  materialbook_id?: string;
  materialbook?: { id?: string };
}

export async function prefetchBookPlan(queryClient: QueryClient, search = ''): Promise<void> {
  const requestedBookId = new URLSearchParams(search).get('book') || '';
  let current: CurrentBook;
  try {
    if (requestedBookId) {
      current = await queryClient.ensureQueryData(
        legacyApiQueryOptions<CurrentBook>(legacyApiTarget(`/wordsapp/user_material_books/${encodeURIComponent(requestedBookId)}`)),
      );
    } else {
      current = await queryClient.ensureQueryData(
        legacyApiQueryOptions<CurrentBook>('/wordsapp/user_material_books/current'),
      );
    }
  } catch {
    return;
  }
  const bookId = current.materialbook_id || current.materialbook?.id;
  await Promise.allSettled([
    bookId ? queryClient.ensureQueryData(
      legacyApiQueryOptions(legacyApiTarget(`/wordsapp/user_material_books/${encodeURIComponent(bookId)}/learning/statuses`)),
    ) : Promise.resolve(),
    queryClient.ensureQueryData(
      legacyApiQueryOptions(legacyApiTarget('/wordsapp/material_book_learning_tasks/ratios', {
        umbook_status: Number(current.status || 0),
      })),
    ),
    queryClient.ensureQueryData(
      legacyApiQueryOptions('/wordslearning/phrase/user_books/current'),
    ),
    queryClient.ensureQueryData(
      legacyApiQueryOptions('/wordslearning/user_learning/intelligent_output/status'),
    ),
  ]);
}
