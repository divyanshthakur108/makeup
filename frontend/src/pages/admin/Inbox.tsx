import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminCall, errMessage, fmtDate, fmtDateTime, isoDay, qs, type Row } from './adminApi';
import { Badge, ConfirmDialog, DeleteButton, Loading, Notice, Pager, STATUS_TONE, cap } from './ui';

type Kind = 'appointments' | 'inquiries';
const STATUSES: Record<Kind, string[]> = {
  appointments: ['pending', 'confirmed', 'completed', 'cancelled'],
  inquiries: ['new', 'read', 'replied', 'archived'],
};

function Item({ kind, r }: { kind: Kind; r: Row }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(String(r.adminNotes ?? ''));
  const [date, setDate] = useState(r.eventDate ? isoDay(r.eventDate) : '');
  const [time, setTime] = useState(String(r.preferredTime ?? ''));
  const [confirmCancel, setConfirmCancel] = useState(false);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['admin', kind] }), qc.invalidateQueries({ queryKey: ['admin', 'stats'] }), qc.invalidateQueries({ queryKey: ['admin', 'calendar'] })]);
  const update = useMutation({ mutationFn: (patch: Record<string, unknown>) => adminCall(`/${kind}/${r._id}`, { method: 'PUT', json: patch }), onSuccess: refresh });
  const del = useMutation({ mutationFn: () => adminCall(`/${kind}/${r._id}`, { method: 'DELETE' }), onSuccess: refresh });
  const phone = String(r.phone ?? '');
  const status = String(r.status);

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-3">
        <button className="min-w-0 flex-1 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <p className="truncate font-display text-xl">{String(r.name)}{kind === 'appointments' && <span className="font-sans text-sm text-charcoal-muted"> · {String(r.service)} · {fmtDate(r.eventDate)}{r.preferredTime ? ` · ${String(r.preferredTime)}` : ''}</span>}</p>
          <p className="truncate text-sm text-charcoal-muted">{kind === 'inquiries' ? String(r.message) : String(r.location || r.message || phone)}</p>
        </button>
        <Badge tone={STATUS_TONE[status]}>{cap(status)}</Badge>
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
              <select id={`st-${r._id}`} className="field" value={status} disabled={update.isPending} onChange={(e) => (e.target.value === 'cancelled' ? setConfirmCancel(true) : update.mutate(e.target.value === 'confirmed' && kind === 'appointments' ? { status: 'confirmed', eventDate: date, preferredTime: time } : { status: e.target.value }))}>
                {STATUSES[kind].map((s) => <option key={s} value={s}>{cap(s)}</option>)}
              </select>
            </div>
            {kind === 'appointments' && (
              <div>
                <label className="label" htmlFor={`dt-${r._id}`}>Date and time</label>
                <div className="flex flex-wrap gap-2">
                  <input id={`dt-${r._id}`} type="date" className="field !w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
                  <input aria-label="Time" type="time" className="field !w-auto" value={time} onChange={(e) => setTime(e.target.value)} />
                  <button className="btn-outline !px-4 !py-2" disabled={update.isPending || !date || (date === isoDay(r.eventDate) && time === String(r.preferredTime ?? ''))} onClick={() => update.mutate({ eventDate: date, preferredTime: time })}>{status === 'confirmed' ? 'Reschedule' : 'Save date/time'}</button>
                </div>
                {status === 'pending' && <p className="help-text">Set a time, then choose Confirmed. Two confirmed bookings cannot be less than 3 hours apart.</p>}
              </div>
            )}
            <div>
              <label className="label" htmlFor={`nt-${r._id}`}>Private notes</label>
              <textarea id={`nt-${r._id}`} rows={2} className="field resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="flex items-center gap-5">
              <button className="btn-outline !px-4 !py-2" disabled={update.isPending || notes === String(r.adminNotes ?? '')} onClick={() => update.mutate({ adminNotes: notes })}>Save notes</button>
              <DeleteButton what={`${kind === 'appointments' ? 'the booking' : 'the message'} from ${String(r.name)}`} disabled={del.isPending} onConfirm={() => del.mutate()} />
            </div>
          </div>
        </div>
      )}
      {confirmCancel && (
        <ConfirmDialog
          danger title="Cancel this booking?" confirmLabel="Yes, cancel booking"
          message={<>Mark the booking for <strong>{String(r.name)}</strong> as cancelled? You can change the status again later.</>}
          onCancel={() => setConfirmCancel(false)} onConfirm={() => { setConfirmCancel(false); update.mutate({ status: 'cancelled' }); }}
        />
      )}
    </li>
  );
}

export function Inbox({ kind, initialStatus = '' }: { kind: Kind; initialStatus?: string }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(initialStatus);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const list = useQuery({
    queryKey: ['admin', kind, page, status, q, from, to],
    queryFn: () => adminCall<Row[]>(`/${kind}${qs({ page, limit: 10, status, q, ...(kind === 'appointments' ? { from, to } : {}) })}`),
    placeholderData: (p) => p,
  });
  const reset = () => { setStatus(''); setQ(''); setFrom(''); setTo(''); setPage(1); };
  const filtered = !!(status || q || from || to);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3" role="group" aria-label="Filter by status">
        {['', ...STATUSES[kind]].map((s) => (
          <button key={s || 'all'} aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }} className={`border px-4 py-2 text-xs uppercase tracking-luxe ${status === s ? 'border-charcoal bg-charcoal text-ivory' : 'border-champagne/40'}`}>{s ? cap(s) : 'All'}</button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <input aria-label="Search" className="field max-w-xs" placeholder={kind === 'appointments' ? 'Search name, phone, service…' : 'Search name, email, message…'} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        {kind === 'appointments' && (
          <>
            <div><label className="label" htmlFor="f-from">Event from</label><input id="f-from" type="date" className="field" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></div>
            <div><label className="label" htmlFor="f-to">to</label><input id="f-to" type="date" className="field" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></div>
          </>
        )}
        {filtered && <button className="btn-ghost" onClick={reset}>Clear filters</button>}
      </div>
      {list.isLoading ? <Loading /> : list.isError ? <Notice kind="error">{errMessage(list.error)}</Notice> : (
        <>
          <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
            {list.data!.data.map((r) => <Item key={r._id} kind={kind} r={r} />)}
          </ul>
          {list.data!.data.length === 0 && <p className="py-10 text-center text-charcoal-muted">{filtered ? 'Nothing matches these filters.' : `No ${kind === 'appointments' ? 'bookings' : 'messages'} yet.`}</p>}
          <Pager meta={list.data!.meta} onPage={setPage} />
        </>
      )}
    </div>
  );
}
