import { BASE_URL } from '../constants/ApiConfig';
import { STORAGE_KEYS } from '../constants/StorageKeys';
import { storage } from '../../storage/storage';

type RequestOptions = Omit<RequestInit, 'headers' | 'signal'> & {
  headers?: Record<string, string>;
  contentType?: string | null;
  authenticated?: boolean;
};

export type ApiResponse<T = unknown> = {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
};

const TIMEOUT = 50_000;

async function request(endpoint: string, options: RequestOptions = {}): Promise<ApiResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  const { contentType = 'application/json', authenticated = true, ...requestOptions } = options;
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

    return {
      ok: response.ok,
      status: response.status,
      data,
    };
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
