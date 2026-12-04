import { BASE_URL } from '../constants/ApiConfig';

type RequestOptions = Omit<RequestInit, 'headers' | 'signal'> & {
  headers?: Record<string, string>;
  contentType?: string | null;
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
  const { contentType = 'application/json', ...requestOptions } = options;
  const headers = {
    ...(contentType ? { 'Content-Type': contentType } : {}),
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
  post: (endpoint: string, body: unknown = null) =>
    request(endpoint, { method: 'POST', ...withJsonBody(body) }),
  postMultipart: (endpoint: string, body: FormData) =>
    request(endpoint, { method: 'POST', body, contentType: null }),
  delete: (endpoint: string, body: unknown = null) =>
    request(endpoint, { method: 'DELETE', ...withJsonBody(body) }),
  patch: (endpoint: string, body: unknown = null) =>
    request(endpoint, { method: 'PATCH', ...withJsonBody(body) }),
};
