import { useSessionStore } from '@/stores/sessionStore';

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

interface RequestOptions {
  skipAuthRecovery?: boolean;
}

let recoveryPromise: Promise<boolean> | null = null;

async function recoverSession(): Promise<boolean> {
  if (!recoveryPromise) {
    recoveryPromise = fetch('/host-session', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    }).then(async (response) => {
      if (!response.ok) return false;
      const session = await response.json() as { user?: never; csrf_token?: string; expires_at?: string };
      if (!session.user || !session.csrf_token || !session.expires_at) return false;
      useSessionStore.getState().setSession(session as never);
      return true;
    }).catch(() => false).finally(() => {
      recoveryPromise = null;
    });
  }
  return recoveryPromise;
}

function errorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object') {
    const candidate = payload as Record<string, unknown>;
    const value = candidate.message ?? candidate.msg ?? candidate.error;
    if (typeof value === 'string' && value) return value;
  }
  return `HTTP ${status}`;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, options: RequestOptions = {}): Promise<T> {
  const execute = async (): Promise<T> => {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json; charset=UTF-8');
    const method = (init.method || 'GET').toUpperCase();
    const csrf = useSessionStore.getState().csrfToken;
    if (csrf && !['GET', 'HEAD', 'OPTIONS'].includes(method)) headers.set('X-CSRF-Token', csrf);
    const response = await fetch(path, {
      ...init,
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try { payload = JSON.parse(text); } catch { payload = text; }
    }
    if (!response.ok) throw new ApiError(response.status, errorMessage(payload, response.status), payload);
    return payload as T;
  };

  try {
    return await execute();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && !options.skipAuthRecovery) {
      if (await recoverSession()) return execute();
      useSessionStore.getState().clear();
      window.dispatchEvent(new Event('shanbei:auth-expired'));
    }
    throw error;
  }
}
