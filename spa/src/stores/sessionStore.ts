import { create } from 'zustand';

export interface SessionUser {
  id: string;
  id_int?: number;
  username: string;
  nickname: string;
  avatar_url?: string;
  avatar_urls?: string[];
}

interface SessionState {
  status: 'unknown' | 'anonymous' | 'authenticated';
  user: SessionUser | null;
  csrfToken: string;
  expiresAt: string;
  setSession: (session: { user: SessionUser; csrf_token: string; expires_at: string }) => void;
  clear: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  status: 'unknown',
  user: null,
  csrfToken: '',
  expiresAt: '',
  setSession: ({ user, csrf_token, expires_at }) => set({
    status: 'authenticated',
    user,
    csrfToken: csrf_token,
    expiresAt: expires_at,
  }),
  clear: () => set({ status: 'anonymous', user: null, csrfToken: '', expiresAt: '' }),
}));
