import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminCall, errMessage, fmtDate, fmtDateTime, qs, type Row } from './adminApi';
import { Badge, DeleteButton, Loading, Notice, Pager } from './ui';

type Kind = 'appointments' | 'inquiries';
const STATUSES: Record<Kind, string[]> = {
  appointments: ['new', 'contacted', 'confirmed', 'completed', 'cancelled'],
  inquiries: ['new', 'read', 'replied', 'archived'],
};
const tone = (s: string) => (s === 'new' ? 'gold' : s === 'confirmed' || s === 'completed' || s === 'replied' ? 'green' : s === 'cancelled' ? 'red' : 'plain') as 'gold' | 'green' | 'red' | 'plain';

function Item({ kind, r, onChanged }: { kind: Kind; r: Row; onChanged: (m: string) => void }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(String(r.adminNotes ?? ''));
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', kind] });
  const update = useMutation({
    mutationFn: (patch: Record<string, unknown>) => adminCall(`/${kind}/${r._id}`, { method: 'PUT', json: patch }),
    onSuccess: async () => { await refresh(); onChanged('Saved.'); },
    onError: (e) => onChanged(errMessage(e)),
  });
  const del = useMutation({
    mutationFn: () => adminCall(`/${kind}/${r._id}`, { method: 'DELETE' }),
    onSuccess: async () => { await refresh(); onChanged('Deleted.'); },
    onError: (e) => onChanged(errMessage(e)),
  });
  const phone = String(r.phone ?? '');
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-3">
        <button className="min-w-0 flex-1 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <p className="truncate font-display text-xl">{String(r.name)}{kind === 'appointments' && <span className="font-sans text-sm text-charcoal-muted"> · {String(r.service)} · {fmtDate(r.eventDate)}</span>}</p>
          <p className="truncate text-sm text-charcoal-muted">{kind === 'inquiries' ? String(r.message) : String(r.location || r.message || phone)}</p>
        </button>
        <Badge tone={tone(String(r.status))}>{String(r.status)}</Badge>
        <span className="text-xs text-charcoal-muted">{fmtDateTime(r.createdAt)}</span>
      </div>
      {open && (
        <div className="mt-4 grid gap-4 bg-ivory-deep p-4 md:grid-cols-2">
          <div className="space-y-1 text-sm">
            {phone && <p>Phone: <a className="underline" href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a> · <a className="underline" href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>}
            {!!r.email && <p>Email: <a className="underline" href={`mailto:${String(r.email)}`}>{String(r.email)}</a></p>}
            {kind === 'appointments' && !!r.location && <p>Location: {String(r.location)}</p>}
            {!!r.message && <p className="whitespace-pre-wrap pt-2">{String(r.message)}</p>}
          </div>
          <div className="space-y-3">
            <div>
              <label className="label" htmlFor={`st-${r._id}`}>Status</label>
              <select id={`st-${r._id}`} className="field" value={String(r.status)} onChange={(e) => update.mutate({ status: e.target.value })}>
                {STATUSES[kind].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor={`nt-${r._id}`}>Private notes</label>
              <textarea id={`nt-${r._id}`} rows={2} className="field resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="flex items-center gap-5">
              <button className="btn-outline !px-4 !py-2" disabled={update.isPending || notes === String(r.adminNotes ?? '')} onClick={() => update.mutate({ adminNotes: notes })}>Save notes</button>
              <DeleteButton disabled={del.isPending} onConfirm={() => del.mutate()} />
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

export function Inbox({ kind }: { kind: Kind }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const list = useQuery({
    queryKey: ['admin', kind, page, status, q],
    queryFn: () => adminCall<Row[]>(`/${kind}${qs({ page, limit: 10, status, q })}`),
    placeholderData: (p) => p,
  });
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {['', ...STATUSES[kind]].map((s) => (
          <button key={s || 'all'} onClick={() => { setStatus(s); setPage(1); }} className={`border px-4 py-2 text-xs uppercase tracking-luxe ${status === s ? 'border-charcoal bg-charcoal text-ivory' : 'border-champagne/40'}`}>{s || 'All'}</button>
        ))}
        <input aria-label="Search" className="field ml-auto max-w-xs" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>
      {msg && <Notice kind={msg === 'Saved.' || msg === 'Deleted.' ? 'ok' : 'error'}>{msg}</Notice>}
      {list.isLoading ? <Loading /> : list.isError ? <Notice kind="error">{errMessage(list.error)}</Notice> : (
        <>
          <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
            {list.data!.data.map((r) => <Item key={r._id} kind={kind} r={r} onChanged={setMsg} />)}
          </ul>
          {list.data!.data.length === 0 && <p className="py-10 text-center text-charcoal-muted">No {kind} {status ? `marked “${status}”` : 'yet'}.</p>}
          <Pager meta={list.data!.meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
