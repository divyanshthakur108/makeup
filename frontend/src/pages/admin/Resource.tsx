import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api';
import { adminCall, errMessage, qs, type Row } from './adminApi';
import { Badge, DeleteButton, Loading, Modal, Notice, Pager } from './ui';
import { ImagePicker } from './MediaLibrary';

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'image';
  help?: string;
  required?: boolean;
  /** For select: static options, or load them from another resource. */
  options?: { value: string; label: string }[];
  optionsFrom?: { path: string; label: string };
  placeholder?: string;
}

export interface ResourceDef {
  path: string; // e.g. '/services'
  label: string; // "Service"
  plural: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
  /** Row summary for the list */
  summary: (r: Row) => { title: string; subtitle?: string; badges?: ReactNode; thumb?: string };
  /** Public query keys to refresh after changes so the live site updates. */
  publicKeys: string[];
  searchable?: boolean;
}

function SelectField({ f, value, onChange }: { f: FieldDef; value: string; onChange: (v: string) => void }) {
  const remote = useQuery({
    queryKey: ['admin-options', f.optionsFrom?.path],
    queryFn: async () => (await adminCall<Row[]>(`${f.optionsFrom!.path}?limit=100`)).data,
    enabled: !!f.optionsFrom,
  });
  const opts = f.options ?? (remote.data ?? []).map((r) => ({ value: r._id, label: String(r[f.optionsFrom!.label]) }));
  return (
    <select id={f.name} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select…</option>
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function RecordForm({ def, initial, onDone }: { def: ResourceDef; initial: Row | null; onDone: (msg: string) => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState<Record<string, unknown>>(() => {
    if (!initial) return { ...def.defaults };
    // Start from every known key (including ones not shown as inputs, like imageSlot) so saving never wipes them.
    const o: Record<string, unknown> = { ...def.defaults };
    for (const key of Object.keys(def.defaults)) {
      const raw = initial[key];
      const f = def.fields.find((x) => x.name === key);
      if (raw === undefined) continue;
      o[key] = f?.type === 'image' || key === 'category' ? (raw as Row | null)?._id ?? raw ?? '' : raw;
    }
    return o;
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = { ...v };
      for (const f of def.fields) {
        if (f.type === 'number') body[f.name] = Number(v[f.name] || 0);
        if (f.type === 'image') body[f.name] = v[f.name] || null;
      }
      return initial
        ? adminCall(`${def.path}/${initial._id}`, { method: 'PUT', json: body })
        : adminCall(def.path, { method: 'POST', json: body });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin', def.path] });
      for (const k of def.publicKeys) await qc.invalidateQueries({ queryKey: [k] });
      onDone(`${def.label} ${initial ? 'updated' : 'created'}.`);
    },
    onError: (e) => setFieldErrors(e instanceof ApiError ? e.fields : {}),
  });
  const set = (name: string, value: unknown) => setV((p) => ({ ...p, [name]: value }));
  const submit = (e: FormEvent) => { e.preventDefault(); setFieldErrors({}); save.mutate(); };

  return (
    <form onSubmit={submit} className="space-y-5">
      {def.fields.map((f) => (
        <div key={f.name}>
          {f.type !== 'checkbox' && <label htmlFor={f.name} className="label">{f.label}{f.required ? ' *' : ''}</label>}
          {f.type === 'text' && <input id={f.name} className="field" value={String(v[f.name] ?? '')} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} />}
          {f.type === 'number' && <input id={f.name} type="number" className="field" value={String(v[f.name] ?? 0)} onChange={(e) => set(f.name, e.target.value)} />}
          {f.type === 'textarea' && <textarea id={f.name} rows={4} className="field resize-none" value={String(v[f.name] ?? '')} onChange={(e) => set(f.name, e.target.value)} />}
          {f.type === 'select' && <SelectField f={f} value={String(v[f.name] ?? '')} onChange={(x) => set(f.name, x)} />}
          {f.type === 'checkbox' && (
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#8F7230]" checked={!!v[f.name]} onChange={(e) => set(f.name, e.target.checked)} />{f.label}</label>
          )}
          {f.type === 'image' && <ImagePicker value={String(v[f.name] ?? '')} slot={String(v.imageSlot ?? '')} onChange={(id) => set(f.name, id)} />}
          {f.help && <p className="help-text">{f.help}</p>}
          {fieldErrors[f.name] && <p className="error-text">{fieldErrors[f.name]}</p>}
        </div>
      ))}
      {save.isError && !Object.keys(fieldErrors).length && <Notice kind="error">{errMessage(save.error)}</Notice>}
      {save.isError && !!Object.keys(fieldErrors).length && <Notice kind="error">Please fix the highlighted fields.</Notice>}
      <div className="flex gap-3 pt-2">
        <button className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</button>
        <button type="button" className="btn-ghost" onClick={() => onDone('')}>Cancel</button>
      </div>
    </form>
  );
}

export function ResourceManager({ def }: { def: ResourceDef }) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const list = useQuery({
    queryKey: ['admin', def.path, page, q],
    queryFn: () => adminCall<Row[]>(`${def.path}${qs({ page, limit: 12, q })}`),
    placeholderData: (prev) => prev,
  });
  const del = useMutation({
    mutationFn: (id: string) => adminCall(`${def.path}/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin', def.path] });
      for (const k of def.publicKeys) await qc.invalidateQueries({ queryKey: [k] });
      setMsg({ kind: 'ok', text: `${def.label} deleted.` });
    },
    onError: (e) => setMsg({ kind: 'error', text: errMessage(e) }),
  });
  const quick = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Record<string, unknown> }) => adminCall(`${def.path}/${id}`, { method: 'PUT', json: patch }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin', def.path] });
      for (const k of def.publicKeys) await qc.invalidateQueries({ queryKey: [k] });
    },
    onError: (e) => setMsg({ kind: 'error', text: errMessage(e) }),
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        {def.searchable !== false ? (
          <input aria-label={`Search ${def.plural}`} className="field max-w-xs" placeholder={`Search ${def.plural.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        ) : <span />}
        <button className="btn-primary" onClick={() => { setMsg(null); setEditing('new'); }}>Add {def.label.toLowerCase()}</button>
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {list.isLoading ? <Loading /> : list.isError ? <Notice kind="error">{errMessage(list.error)}</Notice> : (
        <>
          <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
            {list.data!.data.map((r) => {
              const s = def.summary(r);
              const published = r.published as boolean | undefined;
              return (
                <li key={r._id} className="flex flex-wrap items-center gap-4 py-4">
                  {s.thumb !== undefined && (
                    <div className="h-16 w-14 shrink-0 overflow-hidden bg-blush-light">{s.thumb && <img src={s.thumb} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-xl">{s.title}</p>
                    {s.subtitle && <p className="truncate text-sm text-charcoal-muted">{s.subtitle}</p>}
                    <div className="mt-1 flex flex-wrap gap-2">
                      {s.badges}
                      {published !== undefined && <Badge tone={published ? 'green' : 'plain'}>{published ? 'Published' : 'Hidden'}</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    {published !== undefined && (
                      <button className="underline" disabled={quick.isPending} onClick={() => quick.mutate({ id: r._id, patch: { published: !published } })}>{published ? 'Hide' : 'Publish'}</button>
                    )}
                    <button className="underline" onClick={() => { setMsg(null); setEditing(r); }}>Edit</button>
                    <DeleteButton what={`“${def.summary(r).title}”`} disabled={del.isPending} onConfirm={() => del.mutate(r._id)} />
                  </div>
                </li>
              );
            })}
          </ul>
          {list.data!.data.length === 0 && <p className="py-10 text-center text-charcoal-muted">Nothing here yet.</p>}
          <Pager meta={list.data!.meta} onPage={setPage} />
        </>
      )}
      {editing && (
        <Modal title={editing === 'new' ? `Add ${def.label.toLowerCase()}` : `Edit ${def.label.toLowerCase()}`} onClose={() => setEditing(null)}>
          <RecordForm def={def} initial={editing === 'new' ? null : editing} onDone={(t) => { setEditing(null); if (t) setMsg({ kind: 'ok', text: t }); }} />
        </Modal>
      )}
    </div>
  );
}
