import { apiPage, ApiError, type Page, type RequestOptions } from '@/lib/api';
import { toast } from './toast';

const KEY = 'monia-admin-token';
export const getToken = () => sessionStorage.getItem(KEY) ?? '';
export const setToken = (t: string) => sessionStorage.setItem(KEY, t);
export const clearToken = () => sessionStorage.removeItem(KEY);

/** Authenticated call to /api/admin/*. A 401 clears the session so the dashboard returns to the sign-in screen. */
const DONE: Record<string, string> = { POST: 'Created successfully', PUT: 'Changes saved', DELETE: 'Deleted' };

/** Authenticated call to /api/admin/*. Writes show a success or error notification automatically; a 401 returns to sign-in. */
export async function adminCall<T>(path: string, opts: RequestOptions = {}): Promise<Page<T>> {
  const method = (opts.method ?? 'GET').toUpperCase();
  try {
    const res = await apiPage<T>(`/admin${path}`, { ...opts, token: getToken() });
    if (method !== 'GET') toast('ok', DONE[method] ?? 'Done');
    return res;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      clearToken();
      window.dispatchEvent(new Event('admin-signout'));
    } else if (method !== 'GET') {
      toast('error', err instanceof ApiError ? err.message : 'Something went wrong');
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
/** Event dates are date-only values stored at UTC midnight, so always format them in UTC. */
export const fmtDate = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
export const isoDay = (v: unknown) => new Date(String(v)).toISOString().slice(0, 10);
export const fmtDateTime = (v: unknown) => (v ? new Date(String(v)).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
