import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { config } from '@/config/env';
import { manifest } from '@/components/common/Photo';
import { useSiteImages } from '@/hooks/useSiteImages';
import { usePageTitle } from '@/hooks/usePageTitle';

const KEY = 'monia-admin-token';

function Login({ onToken }: { onToken: (t: string) => void }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErr('');
    try {
      const { token } = await api<{ token: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ email: f.get('email'), password: f.get('password') }) });
      sessionStorage.setItem(KEY, token);
      onToken(token);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Could not sign in');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-5">
      <h2 className="display-md !text-3xl text-center">Admin sign in</h2>
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

function Dashboard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const qc = useQueryClient();
  const { data: overrides = {} } = useSiteImages();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const base = config.apiUrl;
  const call = async (slot: string, init: RequestInit) => {
    setBusy(slot);
    setMsg('');
    try {
      const res = await fetch(`${base}/images/${slot}`, { ...init, headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => null);
      if (res.status === 401) { onLogout(); return; }
      if (!res.ok) throw new Error(body?.message ?? 'Request failed');
      await qc.invalidateQueries({ queryKey: ['site-images'] });
      setMsg(init.method === 'DELETE' ? `Restored the original for “${slot}”.` : `Replaced “${slot}”.`);
    } catch (x) {
      setMsg(x instanceof Error ? x.message : 'Something went wrong');
    } finally {
      setBusy('');
    }
  };
  const upload = (slot: string, file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    void call(slot, { method: 'PUT', body: fd });
  };
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-charcoal-soft">Choose “Replace” on any image to upload your own photo (JPG, PNG, WebP or AVIF, up to 12 MB). It appears on the site straight away.</p>
        <button onClick={onLogout} className="btn-ghost">Sign out</button>
      </div>
      {msg && <p role="status" className="mb-6 border border-champagne/40 bg-blush-light px-4 py-3 text-sm">{msg}</p>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
        {Object.entries(manifest).map(([slot, m]) => {
          const o = overrides[slot];
          return (
            <li key={slot} className="card !p-3">
              <div className="aspect-[4/5] overflow-hidden bg-blush-light">
                <img src={o?.url ?? `/images/${slot}-480.webp`} alt={m.alt} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <p className="mt-3 truncate text-sm font-medium" title={slot}>{slot}</p>
              <p className="text-xs text-charcoal-muted">{o ? 'Your photo' : 'Demo photo'}</p>
              <label className={`btn-outline mt-3 !w-full !px-3 !py-2 cursor-pointer text-center ${busy === slot ? 'opacity-50' : ''}`}>
                {busy === slot ? 'Working…' : 'Replace'}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={!!busy} onChange={(e) => { upload(slot, e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {o && <button className="mt-2 w-full text-xs underline" disabled={!!busy} onClick={() => call(slot, { method: 'DELETE' })}>Restore original</button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function Admin() {
  usePageTitle('Admin');
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const logout = () => { sessionStorage.removeItem(KEY); setToken(''); };
  return (
    <section className="section container-luxe">
      <meta name="robots" content="noindex" />
      <h1 className="display-lg mb-10 text-center">Image manager</h1>
      {token ? <Dashboard token={token} onLogout={logout} /> : <Login onToken={setToken} />}
    </section>
  );
}
