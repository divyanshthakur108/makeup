import { useQuery } from '@tanstack/react-query';
import { adminCall, errMessage, fmtDate, fmtDateTime, type Row } from './adminApi';
import { Badge, Loading, Notice, STATUS_TONE, cap } from './ui';

interface Stats {
  appointments: Record<'pending' | 'confirmed' | 'completed' | 'cancelled', number>;
  upcoming: Row[];
  inquiries: { new: number; recent: Row[] };
  content: { services: number; portfolio: number; testimonialsAwaitingApproval: number; media: number };
}

function Stat({ label, value, tone, onClick }: { label: string; value: number; tone?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card !p-5 text-left transition hover:-translate-y-0.5">
      <p className="eyebrow !text-[10px]">{label}</p>
      <p className={`mt-2 font-display text-5xl ${tone ?? ''}`}>{value}</p>
    </button>
  );
}

export function Overview({ go }: { go: (tab: string) => void }) {
  const q = useQuery({ queryKey: ['admin', 'stats'], queryFn: async () => (await adminCall<Stats>('/stats')).data });
  if (q.isLoading) return <Loading />;
  if (q.isError) return <Notice kind="error">{errMessage(q.error)}</Notice>;
  const s = q.data!;
  const attention = s.appointments.pending + s.inquiries.new;

  return (
    <div className="space-y-10">
      <p className="lead">
        {attention ? <>You have <strong>{s.appointments.pending}</strong> booking request{s.appointments.pending === 1 ? '' : 's'} waiting and <strong>{s.inquiries.new}</strong> new message{s.inquiries.new === 1 ? '' : 's'}.</> : 'You are all caught up. No new requests or messages.'}
      </p>

      <section aria-label="Booking summary" className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Pending" value={s.appointments.pending} tone="text-champagne-dark" onClick={() => go('appointments')} />
        <Stat label="Confirmed" value={s.appointments.confirmed} tone="text-green-800" onClick={() => go('appointments')} />
        <Stat label="Completed" value={s.appointments.completed} tone="text-sky-800" onClick={() => go('appointments')} />
        <Stat label="Cancelled" value={s.appointments.cancelled} tone="text-red-700" onClick={() => go('appointments')} />
        <Stat label="New messages" value={s.inquiries.new} onClick={() => go('inquiries')} />
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="display-md !text-2xl">Upcoming bookings</h3>
            <button className="text-sm underline" onClick={() => go('calendar')}>Open calendar</button>
          </div>
          {s.upcoming.length === 0 ? <p className="py-6 text-charcoal-muted">No upcoming bookings yet.</p> : (
            <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
              {s.upcoming.map((a) => (
                <li key={a._id} className="flex items-center gap-3 py-3">
                  <div className="w-24 shrink-0 text-sm">{fmtDate(a.eventDate)}{a.preferredTime ? <span className="block text-xs text-charcoal-muted">{String(a.preferredTime)}</span> : null}</div>
                  <div className="min-w-0 flex-1"><p className="truncate">{String(a.name)}</p><p className="truncate text-xs text-charcoal-muted">{String(a.service)}{a.location ? ` · ${String(a.location)}` : ''}</p></div>
                  <Badge tone={STATUS_TONE[String(a.status)]}>{cap(String(a.status))}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="display-md !text-2xl">Latest messages</h3>
            <button className="text-sm underline" onClick={() => go('inquiries')}>View all</button>
          </div>
          {s.inquiries.recent.length === 0 ? <p className="py-6 text-charcoal-muted">No messages yet.</p> : (
            <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
              {s.inquiries.recent.map((m) => (
                <li key={m._id} className="py-3">
                  <div className="flex items-center justify-between gap-3"><p className="truncate">{String(m.name)}</p><span className="shrink-0 text-xs text-charcoal-muted">{fmtDateTime(m.createdAt)}</span></div>
                  <p className="truncate text-sm text-charcoal-muted">{String(m.message)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-label="Website content" className="grid gap-4 md:grid-cols-4">
        <Stat label="Services live" value={s.content.services} onClick={() => go('services')} />
        <Stat label="Portfolio photos live" value={s.content.portfolio} onClick={() => go('portfolio')} />
        <Stat label="Testimonials to approve" value={s.content.testimonialsAwaitingApproval} onClick={() => go('testimonials')} />
        <Stat label="Uploaded photos" value={s.content.media} onClick={() => go('media')} />
      </section>

      <section>
        <h3 className="display-md mb-3 !text-2xl">Quick actions</h3>
        <div className="flex flex-wrap gap-3">
          <button className="btn-outline" onClick={() => go('media')}>Upload a photo</button>
          <button className="btn-outline" onClick={() => go('portfolio')}>Add to portfolio</button>
          <button className="btn-outline" onClick={() => go('pricing')}>Update prices</button>
          <button className="btn-outline" onClick={() => go('homepage')}>Edit homepage text</button>
          <a className="btn-ghost" href="/" target="_blank" rel="noopener noreferrer">View website ↗</a>
        </div>
      </section>
    </div>
  );
}
