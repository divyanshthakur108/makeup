import { useState, type ReactNode } from 'react';
import type { PageMeta } from '@/lib/api';

export function Pager({ meta, onPage }: { meta?: PageMeta; onPage: (p: number) => void }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav className="mt-6 flex items-center justify-center gap-4 text-sm" aria-label="Pagination">
      <button className="btn-ghost !px-3" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>‹ Previous</button>
      <span>Page {meta.page} of {meta.pages} · {meta.total} total</span>
      <button className="btn-ghost !px-3" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>Next ›</button>
    </nav>
  );
}

export function Notice({ kind = 'ok', children }: { kind?: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`mb-5 border px-4 py-3 text-sm ${kind === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-champagne/40 bg-blush-light'}`}>
      {children}
    </p>
  );
}

export function Badge({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'gold' | 'green' | 'red' }) {
  const t = { plain: 'bg-ivory-deep text-charcoal-soft', gold: 'bg-champagne-light/60 text-charcoal', green: 'bg-green-100 text-green-900', red: 'bg-red-100 text-red-800' }[tone];
  return <span className={`inline-block px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider ${t}`}>{children}</span>;
}

/** Two-step delete so nothing is removed by a single stray click (and no blocking browser dialog). */
export function DeleteButton({ onConfirm, disabled }: { onConfirm: () => void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  return armed ? (
    <span className="inline-flex items-center gap-2 text-sm">
      Delete?
      <button className="font-medium text-red-700 underline" disabled={disabled} onClick={() => { setArmed(false); onConfirm(); }}>Yes</button>
      <button className="underline" onClick={() => setArmed(false)}>No</button>
    </span>
  ) : (
    <button className="text-sm text-red-700 underline" disabled={disabled} onClick={() => setArmed(true)}>Delete</button>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-charcoal/70 p-4 md:p-10" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-2xl bg-ivory p-6 shadow-soft md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="display-md !text-3xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-3xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Loading = () => <p className="py-10 text-center text-charcoal-muted">Loading…</p>;
