import { config } from '@/config/env';

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: { path: string; message: string }[]) {
    super(message);
  }
  /** Field-level validation messages from the API, keyed by field name. */
  get fields(): Record<string, string> {
    return Object.fromEntries((this.details ?? []).filter((d) => d?.path).map((d) => [d.path, d.message]));
  }
}

export interface PageMeta { page: number; limit: number; total: number; pages: number }
export interface Page<T> { data: T; meta?: PageMeta }

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  token?: string;
  json?: unknown;
  form?: FormData;
}

/** Calls the API and returns { data, meta }. Throws ApiError for any non-2xx response or network failure. */
export async function apiPage<T>(path: string, { token, json, form, headers, ...init }: RequestOptions = {}): Promise<Page<T>> {
  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}${path}`, {
      ...init,
      headers: {
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Please check your connection and try again.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.message ?? res.statusText, body?.details);
  return { data: body?.data as T, meta: body?.meta };
}

export async function api<T>(path: string, opts?: RequestOptions): Promise<T> {
  return (await apiPage<T>(path, opts)).data;
}
