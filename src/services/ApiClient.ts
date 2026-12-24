import { jwtDecode } from 'jwt-decode';

import { BASE_URL, ENDPOINTS } from '../constants/ApiConfig';
import { STORAGE_KEYS } from '../constants/StorageKeys';
import { storage } from '../../storage/storage';

type RequestOptions = Omit<RequestInit, 'headers' | 'signal'> & {
  headers?: Record<string, string>;
  contentType?: string | null;
  authenticated?: boolean;
  isRetry?: boolean;
};

export type ApiResponse<T = unknown> = {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
};

const TIMEOUT = 50_000;
const TOKEN_REFRESH_WINDOW_MS = 60_000;
type AuthLifecycleHandlers = {
  onSessionExpired: () => void;
  onUserUpdated: (user: unknown) => void;
};

let authLifecycleHandlers: AuthLifecycleHandlers | null = null;
let refreshRequest: Promise<boolean> | null = null;
let isSessionInvalidated = false;

export function registerAuthLifecycleHandlers(handlers: AuthLifecycleHandlers): () => void {
  authLifecycleHandlers = handlers;
  return () => {
    if (authLifecycleHandlers === handlers) {
      authLifecycleHandlers = null;
    }
  };
}

export function resetAuthenticationState(): void {
  isSessionInvalidated = false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getAccessTokenExpiration(accessToken: string): number | null {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(accessToken);
    return typeof exp === 'number' && Number.isFinite(exp) ? exp * 1000 : null;
  } catch (error) {
    console.error('[ApiClient] Unable to read the access token expiration.', error);
    return null;
  }
}

function parseRefreshedSession(value: unknown): {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    full_name: string | null;
    age: number | null;
    gender: string | null;
  };
} | null {
  if (!isRecord(value) || !isRecord(value.user)) {
    return null;
  }
  const { access_token: accessToken, refresh_token: refreshToken, user } = value;
  if (
    typeof accessToken !== 'string' ||
    !accessToken ||
    typeof refreshToken !== 'string' ||
    !refreshToken ||
    typeof user.id !== 'string' ||
    typeof user.email !== 'string'
  ) {
    return null;
  }
  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      full_name: typeof user.full_name === 'string' ? user.full_name : null,
      age: typeof user.age === 'number' ? user.age : null,
      gender: typeof user.gender === 'string' ? user.gender : null,
    },
  };
}

async function invalidateSession(): Promise<void> {
  if (isSessionInvalidated) {
    return;
  }
  isSessionInvalidated = true;
  if (!(await storage.clearSession())) {
    console.error('[ApiClient] Failed to clear the expired authentication session.');
  }
  if (authLifecycleHandlers) {
    authLifecycleHandlers.onSessionExpired();
  } else {
    console.error('[ApiClient] No auth lifecycle handler is registered for session expiry.');
  }
}

async function performRefresh(): Promise<boolean> {
  const refreshToken = await storage.getSecure(STORAGE_KEYS.SECURE.REFRESH_TOKEN);
  if (!refreshToken) {
    return false;
  }

  const result = await request(
    ENDPOINTS.refresh,
    {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
      authenticated: false,
      isRetry: true,
    },
  );
  if (!result.ok) {
    console.error('[ApiClient] Token refresh request failed.', {
      status: result.status,
      error: result.error,
    });
    return false;
  }

  const session = parseRefreshedSession(result.data);
  if (!session) {
    console.error('[ApiClient] Token refresh returned an invalid session payload.');
    return false;
  }

  const [accessTokenSaved, refreshTokenSaved, userSaved] = await Promise.all([
    storage.setSecure(STORAGE_KEYS.SECURE.ACCESS_TOKEN, session.accessToken),
    storage.setSecure(STORAGE_KEYS.SECURE.REFRESH_TOKEN, session.refreshToken),
    storage.set(STORAGE_KEYS.SESSION.USER, session.user),
  ]);
  if (!accessTokenSaved || !refreshTokenSaved || !userSaved) {
    console.error('[ApiClient] Failed to persist the refreshed authentication session.');
    return false;
  }

  authLifecycleHandlers?.onUserUpdated(session.user);
  return true;
}

async function refreshSession(): Promise<boolean> {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const refreshed = await performRefresh();
      if (!refreshed) {
        await invalidateSession();
      }
      return refreshed;
    })().finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

export async function refreshAccessTokenIfExpired(accessToken: string): Promise<boolean> {
  const expiresAt = getAccessTokenExpiration(accessToken);
  if (expiresAt === null || expiresAt > Date.now() + TOKEN_REFRESH_WINDOW_MS) {
    return true;
  }
  return refreshSession();
}

async function request(endpoint: string, options: RequestOptions = {}): Promise<ApiResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  const {
    contentType = 'application/json',
    authenticated = true,
    isRetry = false,
    ...requestOptions
  } = options;
  if (authenticated && isSessionInvalidated) {
    clearTimeout(timer);
    return {
      ok: false,
      status: 401,
      data: null,
      error: 'The authentication session has expired.',
    };
  }
  const accessToken = authenticated
    ? await storage.getSecure(STORAGE_KEYS.SECURE.ACCESS_TOKEN)
    : null;
  const headers = {
    ...(contentType ? { 'Content-Type': contentType } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...requestOptions.headers,
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...requestOptions,
      headers,
      signal: controller.signal,
    });

    let data: unknown = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    const result: ApiResponse = {
      ok: response.ok,
      status: response.status,
      data,
    };
    if (response.status === 401 && authenticated) {
      if (isRetry) {
        await invalidateSession();
      } else if (await refreshSession()) {
        return request(endpoint, { ...options, isRetry: true });
      }
    }
    return result;
  } catch (error) {
    const isTimeout =
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      error.name === 'AbortError';

    return {
      ok: false,
      status: isTimeout ? 408 : 0,
      data: null,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timer);
  }
}

function withJsonBody(body: unknown): { body?: string } {
  if (body === null || body === undefined) {
    return {};
  }

  const serializedBody = JSON.stringify(body);
  return serializedBody === undefined ? {} : { body: serializedBody };
}

export const apiClient = {
  get: (endpoint: string) => request(endpoint, { method: 'GET' }),
  post: (endpoint: string, body: unknown = null, options: Pick<RequestOptions, 'authenticated'> = {}) =>
    request(endpoint, { method: 'POST', ...withJsonBody(body), ...options }),
  postMultipart: (endpoint: string, body: FormData) =>
    request(endpoint, { method: 'POST', body, contentType: null }),
  delete: (endpoint: string, body: unknown = null) =>
    request(endpoint, { method: 'DELETE', ...withJsonBody(body) }),
  patch: (endpoint: string, body: unknown = null) =>
    request(endpoint, { method: 'PATCH', ...withJsonBody(body) }),
};
