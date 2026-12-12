import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import type { SessionUser } from '@/stores/sessionStore';

export interface AuthSession {
  authenticated: boolean;
  user?: SessionUser;
  csrf_token?: string;
  expires_at?: string;
}

export async function fetchSession(): Promise<AuthSession> {
  try {
    return await apiRequest<AuthSession>('/host-session', {}, { skipAuthRecovery: true });
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && (error as { status: number }).status === 401) {
      return { authenticated: false };
    }
    throw error;
  }
}

export const sessionQueryOptions = queryOptions({
  queryKey: ['auth', 'session'] as const,
  queryFn: fetchSession,
  staleTime: 5 * 60_000,
  gcTime: 30 * 60_000,
  retry: false,
});

export function loginWithPassword(account: string, password: string): Promise<AuthSession> {
  return apiRequest<AuthSession>('/host-login', {
    method: 'POST',
    body: JSON.stringify({ account, password }),
  }, { skipAuthRecovery: true });
}

export function logoutLocal(): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>('/host-logout', { method: 'POST' });
}

export function changeLocalPassword(currentPassword: string, newPassword: string): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>('/host-password', {
    method: 'PUT',
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  });
}
