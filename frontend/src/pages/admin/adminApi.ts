import { apiPage, ApiError, type Page, type RequestOptions } from '@/lib/api';

const KEY = 'monia-admin-token';
export const getToken = () => sessionStorage.getItem(KEY) ?? '';
export const setToken = (t: string) => sessionStorage.setItem(KEY, t);
export const clearToken = () => sessionStorage.removeItem(KEY);

/** Authenticated call to /api/admin/*. A 401 clears the session so the dashboard returns to the sign-in screen. */
export async function adminCall<T>(path: string, opts: RequestOptions = {}): Promise<Page<T>> {
  try {
    return await apiPage<T>(`/admin${path}`, { ...opts, token: getToken() });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      clearToken();
      window.dispatchEvent(new Event('admin-signout'));
    }
    throw err;
  }
}

export const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const errMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong');

export interface Row { _id: string; [k: string]: unknown }
export const fmtDate = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const fmtDateTime = (v: unknown) => (v ? new Date(String(v)).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
