import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { PageMeta } from '@/lib/api';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { subscribeToasts, type ToastMsg } from './toast';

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

export type Tone = 'plain' | 'gold' | 'green' | 'red' | 'blue';
export function Badge({ children, tone = 'plain' }: { children: ReactNode; tone?: Tone }) {
  const t = {
    plain: 'bg-ivory-deep text-charcoal-soft', gold: 'bg-champagne-light/60 text-charcoal', green: 'bg-green-100 text-green-900',
    red: 'bg-red-100 text-red-800', blue: 'bg-sky-100 text-sky-900',
  }[tone];
  return <span className={`inline-block px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider ${t}`}>{children}</span>;
}

/** Colour for each booking status, used by badges and the calendar. */
export const STATUS_TONE: Record<string, Tone> = { pending: 'gold', confirmed: 'green', completed: 'blue', cancelled: 'red', new: 'gold', read: 'plain', replied: 'green', archived: 'plain' };
export const STATUS_DOT: Record<string, string> = { pending: 'bg-champagne', confirmed: 'bg-green-600', completed: 'bg-sky-600', cancelled: 'bg-red-500' };
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function Modal({ title, onClose, children, z = 120, narrow = false }: { title: string; onClose: () => void; children: ReactNode; z?: number; narrow?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(true, ref);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  // Portal: a transformed ancestor (animated cards) would otherwise become the containing block of `fixed` and trap the dialog inside it.
  return createPortal(
    <div style={{ zIndex: z }} className="fixed inset-0 flex items-start justify-center overflow-y-auto bg-charcoal/70 p-4 md:p-10" data-lenis-prevent onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`w-full bg-ivory p-6 shadow-soft outline-none md:p-8 ${narrow ? 'mt-[15vh] max-w-md' : 'max-w-2xl'}`}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="display-md !text-3xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-3xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** In-page confirmation (no blocking browser dialog). */
export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }: {
  title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel} z={140} narrow>
      <p className="text-charcoal-soft">{message}</p>
      <div className="mt-7 flex justify-end gap-3">
        <button className="btn-ghost" onClick={onCancel}>Keep it</button>
        <button className={danger ? 'btn-primary !bg-red-700 hover:!bg-red-800' : 'btn-primary'} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function DeleteButton({ onConfirm, disabled, what = 'this item' }: { onConfirm: () => void; disabled?: boolean; what?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="text-sm text-red-700 underline" disabled={disabled} onClick={() => setOpen(true)}>Delete</button>
      {open && (
        <ConfirmDialog
          danger title="Delete permanently?" confirmLabel="Yes, delete"
          message={<>You are about to delete <strong>{what}</strong>. This cannot be undone.</>}
          onCancel={() => setOpen(false)} onConfirm={() => { setOpen(false); onConfirm(); }}
        />
      )}
    </>
  );
}

/** Success / error notifications raised by any admin API write. */
export function Toaster() {
  const [items, setItems] = useState<ToastMsg[]>([]);
  useEffect(() => subscribeToasts((t) => {
    setItems((p) => [...p.slice(-3), t]);
    window.setTimeout(() => setItems((p) => p.filter((x) => x.id !== t.id)), t.kind === 'error' ? 6000 : 3500);
  }), []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 top-24 z-[200] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-3">
      {items.map((t) => (
        <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className={`pointer-events-auto border-l-4 px-4 py-3 text-sm shadow-soft ${t.kind === 'error' ? 'border-red-600 bg-red-50 text-red-900' : 'border-champagne bg-ivory text-charcoal'}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

export const Loading = () => <p className="py-10 text-center text-charcoal-muted" role="status">Loading…</p>;
