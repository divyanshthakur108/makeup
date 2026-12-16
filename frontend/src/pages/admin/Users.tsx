import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '@/lib/api';
import { adminCall, errMessage, fmtDateTime, getToken, setToken, type Row } from './adminApi';
import { Badge, DeleteButton, Loading, Notice } from './ui';

export function Users({ meId }: { meId: string }) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'users'], queryFn: () => adminCall<Row[]>('/users') });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [f, setF] = useState({ email: '', name: '', password: '', role: 'editor' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'users'] });
  const fail = (e: unknown) => setMsg({ kind: 'error', text: errMessage(e) });

  const create = useMutation({
    mutationFn: () => adminCall('/users', { method: 'POST', json: f }),
    onSuccess: async () => { setF({ email: '', name: '', password: '', role: 'editor' }); setErrors({}); setMsg({ kind: 'ok', text: 'User created.' }); await refresh(); },
    onError: (e) => { setErrors(e instanceof ApiError ? e.fields : {}); fail(e); },
  });
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => adminCall(`/users/${id}`, { method: 'PUT', json: body }),
    onSuccess: async () => { setMsg({ kind: 'ok', text: 'User updated.' }); await refresh(); },
    onError: fail,
  });
  const del = useMutation({
    mutationFn: (id: string) => adminCall(`/users/${id}`, { method: 'DELETE' }),
    onSuccess: async () => { setMsg({ kind: 'ok', text: 'User deleted.' }); await refresh(); },
    onError: fail,
  });
  const submit = (e: FormEvent) => { e.preventDefault(); setMsg(null); create.mutate(); };

  return (
    <div className="space-y-10">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {list.isLoading ? <Loading /> : (
        <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
          {list.data?.data.map((u) => (
            <li key={u._id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-xl">{String(u.name || u.email)}{u._id === meId && <span className="font-sans text-sm text-charcoal-muted"> (you)</span>}</p>
                <p className="truncate text-sm text-charcoal-muted">{String(u.email)} · last sign-in {u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : 'never'}</p>
              </div>
              <Badge tone={u.role === 'admin' ? 'gold' : 'plain'}>{String(u.role)}</Badge>
              {!u.active && <Badge tone="red">Disabled</Badge>}
              <div className="flex items-center gap-4 text-sm">
                <button className="underline" disabled={patch.isPending} onClick={() => patch.mutate({ id: u._id, body: { role: u.role === 'admin' ? 'editor' : 'admin' } })}>Make {u.role === 'admin' ? 'editor' : 'admin'}</button>
                {u._id !== meId && <button className="underline" disabled={patch.isPending} onClick={() => patch.mutate({ id: u._id, body: { active: !u.active } })}>{u.active ? 'Disable' : 'Enable'}</button>}
                {u._id !== meId && <DeleteButton disabled={del.isPending} onConfirm={() => del.mutate(u._id)} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="card grid max-w-3xl gap-5 md:grid-cols-2">
        <h3 className="display-md !text-2xl md:col-span-2">Add a team member</h3>
        {([['email', 'Email', 'email'], ['name', 'Name', 'text'], ['password', 'Temporary password', 'password']] as const).map(([k, label, type]) => (
          <div key={k}>
            <label className="label" htmlFor={`u-${k}`}>{label}</label>
            <input id={`u-${k}`} type={type} className="field" autoComplete={k === 'password' ? 'new-password' : 'off'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
            {errors[k] && <p className="error-text">{errors[k]}</p>}
          </div>
        ))}
        <div>
          <label className="label" htmlFor="u-role">Role</label>
          <select id="u-role" className="field" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="editor">Editor: manages content and enquiries</option>
            <option value="admin">Admin: also manages settings and users</option>
          </select>
        </div>
        <div className="md:col-span-2"><button className="btn-primary" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create user'}</button></div>
      </form>
    </div>
  );
}

export function Account() {
  const [f, setF] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const change = useMutation({
    mutationFn: () => api<{ token: string }>('/auth/change-password', { method: 'POST', json: f, token: getToken() }),
    onSuccess: (data) => { setToken(data.token); setF({ currentPassword: '', newPassword: '' }); setErrors({}); setMsg({ kind: 'ok', text: 'Password changed. Other devices have been signed out.' }); },
    onError: (e) => { setErrors(e instanceof ApiError ? e.fields : {}); setMsg({ kind: 'error', text: errMessage(e) }); },
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); setMsg(null); change.mutate(); }} className="card max-w-md space-y-5">
      <h3 className="display-md !text-2xl">Change password</h3>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div><label className="label" htmlFor="cur">Current password</label><input id="cur" type="password" autoComplete="current-password" className="field" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></div>
      <div><label className="label" htmlFor="new">New password</label><input id="new" type="password" autoComplete="new-password" className="field" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
        <p className="help-text">At least 10 characters with a letter and a number.</p>{errors.newPassword && <p className="error-text">{errors.newPassword}</p>}</div>
      <button className="btn-primary" disabled={change.isPending}>{change.isPending ? 'Saving…' : 'Change password'}</button>
    </form>
  );
}
