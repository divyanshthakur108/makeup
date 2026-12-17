import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminCall, errMessage, isoDay, type Row } from './adminApi';
import { Badge, ConfirmDialog, Loading, Notice, STATUS_DOT, STATUS_TONE, cap } from './ui';

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

export function BookingCalendar({ openAppointments }: { openAppointments: () => void }) {
  const qc = useQueryClient();
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)));
  const [selected, setSelected] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Row | null>(null);
  const month = monthKey(cursor);

  const list = useQuery({ queryKey: ['admin', 'calendar', month], queryFn: async () => (await adminCall<Row[]>(`/calendar?month=${month}`)).data, placeholderData: (p) => p });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminCall(`/appointments/${id}`, { method: 'PUT', json: { status } }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['admin', 'calendar'] }), qc.invalidateQueries({ queryKey: ['admin', 'appointments'] }), qc.invalidateQueries({ queryKey: ['admin', 'stats'] })]),
  });

  const byDay = new Map<string, Row[]>();
  for (const a of list.data ?? []) {
    const k = isoDay(a.eventDate);
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  }

  const y = cursor.getUTCFullYear();
  const m = cursor.getUTCMonth();
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const today = new Date().toISOString().slice(0, 10);
  const keyOf = (d: number) => `${month}-${String(d).padStart(2, '0')}`;
  const move = (n: number) => { setCursor(new Date(Date.UTC(y, m + n, 1))); setSelected(null); };
  const dayItems = selected ? byDay.get(selected) ?? [] : [];
  const total = list.data?.length ?? 0;

  const change = (a: Row, status: string) => (status === 'cancelled' ? setPendingCancel(a) : update.mutate({ id: a._id, status }));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:gap-3">
          <button className="btn-ghost !px-3" onClick={() => move(-1)} aria-label="Previous month">‹</button>
          <h3 className="display-md min-w-[10rem] text-center !text-2xl sm:!text-3xl">{cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h3>
          <button className="btn-ghost !px-3" onClick={() => move(1)} aria-label="Next month">›</button>
          <button className="btn-ghost" onClick={() => { setCursor(new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))); setSelected(null); }}>Today</button>
        </div>
        <ul className="flex flex-wrap gap-4 text-xs text-charcoal-soft" aria-label="Legend">
          {STATUSES.map((s) => <li key={s} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[s]}`} />{cap(s)}</li>)}
        </ul>
      </div>

      {list.isError && <Notice kind="error">{errMessage(list.error)}</Notice>}
      {list.isLoading ? <Loading /> : (
        <>
          <div role="grid" aria-label={`Bookings for ${month}`} className="grid grid-cols-7 border-l border-t border-champagne/30 text-sm">
            {DOW.map((d) => <div key={d} role="columnheader" className="border-b border-r border-champagne/30 bg-ivory-deep py-2 text-center text-[11px] uppercase tracking-luxe">{d}</div>)}
            {cells.map((d, i) => {
              if (d === null) return <div key={`b${i}`} className="min-h-[5.5rem] border-b border-r border-champagne/30 bg-ivory-deep/40" />;
              const k = keyOf(d);
              const items = byDay.get(k) ?? [];
              const active = items.filter((a) => a.status !== 'cancelled').length;
              return (
                <button
                  key={k} role="gridcell" onClick={() => setSelected(k)} aria-label={`${k}: ${items.length} booking${items.length === 1 ? '' : 's'}`} aria-pressed={selected === k}
                  className={`min-h-[5.5rem] border-b border-r border-champagne/30 p-1.5 text-left align-top transition hover:bg-blush-light ${selected === k ? 'bg-blush' : ''}`}
                >
                  <span className={`inline-flex h-6 w-6 items-center justify-center text-xs ${k === today ? 'rounded-full bg-charcoal text-ivory' : ''}`}>{d}</span>
                  <span className="mt-1 hidden flex-col gap-0.5 md:flex">
                    {items.slice(0, 2).map((a) => (
                      <span key={a._id} className="flex items-center gap-1 truncate text-[11px]"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[String(a.status)]}`} /><span className="truncate">{String(a.name)}</span></span>
                    ))}
                    {items.length > 2 && <span className="text-[11px] text-charcoal-muted">+{items.length - 2} more</span>}
                  </span>
                  {items.length > 0 && <span className="mt-1 flex gap-0.5 md:hidden">{items.slice(0, 4).map((a) => <span key={a._id} className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[String(a.status)]}`} />)}</span>}
                  {active > 1 && <span className="sr-only">{active} active</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-charcoal-muted">{total} booking{total === 1 ? '' : 's'} this month. Select a day to see and update them.</p>
        </>
      )}

      {selected && (
        <section className="mt-8" aria-label={`Bookings on ${selected}`}>
          <h4 className="display-md !text-2xl">{new Date(`${selected}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</h4>
          {dayItems.length === 0 ? <p className="py-6 text-charcoal-muted">No bookings on this day. It is free.</p> : (
            <ul className="mt-3 divide-y divide-champagne/30 border-y border-champagne/30">
              {dayItems.map((a) => (
                <li key={a._id} className="flex flex-wrap items-center gap-4 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xl">{String(a.name)} <span className="font-sans text-sm text-charcoal-muted">· {String(a.service)}</span></p>
                    <p className="text-sm text-charcoal-muted">{a.preferredTime ? `${String(a.preferredTime)} · ` : ''}{String(a.phone)}{a.location ? ` · ${String(a.location)}` : ''}</p>
                  </div>
                  <Badge tone={STATUS_TONE[String(a.status)]}>{cap(String(a.status))}</Badge>
                  <label className="sr-only" htmlFor={`cal-${a._id}`}>Change status</label>
                  <select id={`cal-${a._id}`} className="field !w-auto !py-1.5" value={String(a.status)} disabled={update.isPending} onChange={(e) => change(a, e.target.value)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{cap(s)}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          )}
          <button className="mt-4 text-sm underline" onClick={openAppointments}>Open full appointment list</button>
        </section>
      )}

      {pendingCancel && (
        <ConfirmDialog
          danger title="Cancel this booking?" confirmLabel="Yes, cancel booking"
          message={<>Mark the booking for <strong>{String(pendingCancel.name)}</strong> as cancelled? You can change the status again later.</>}
          onCancel={() => setPendingCancel(null)} onConfirm={() => { update.mutate({ id: pendingCancel._id, status: 'cancelled' }); setPendingCancel(null); }}
        />
      )}
    </div>
  );
}
