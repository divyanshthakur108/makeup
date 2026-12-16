import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { adminCall, errMessage, type Row } from './adminApi';
import { Loading, Notice } from './ui';

export function Pricing({ isAdmin }: { isAdmin: boolean }) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', '/services', 'pricing'], queryFn: async () => (await adminCall<Row[]>('/services?limit=100')).data });
  const settings = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api<Record<string, string>>('/settings', { cache: 'no-store' }) });
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  useEffect(() => { if (list.data) setPrices(Object.fromEntries(list.data.map((s) => [s._id, String(s.startingPrice ?? '')]))); }, [list.data]);
  useEffect(() => { if (settings.data) setNote(settings.data.pricingNote ?? ''); }, [settings.data]);

  const dirty = (list.data ?? []).filter((s) => prices[s._id] !== undefined && prices[s._id] !== String(s.startingPrice ?? ''));
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', '/services'] });
    await qc.invalidateQueries({ queryKey: ['services'] });
  };
  const save = useMutation({
    mutationFn: () => Promise.all(dirty.map((s) => adminCall(`/services/${s._id}`, { method: 'PUT', json: { startingPrice: prices[s._id]!.trim() } }))),
    onSuccess: refresh,
  });
  const saveNote = useMutation({
    mutationFn: () => adminCall('/settings', { method: 'PUT', json: { pricingNote: note } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); await qc.invalidateQueries({ queryKey: ['settings'] }); },
  });

  if (list.isLoading) return <Loading />;
  if (list.isError) return <Notice kind="error">{errMessage(list.error)}</Notice>;
  return (
    <div className="max-w-3xl">
      <p className="mb-6 text-charcoal-soft">Enter a “starting from” price for each service, for example <em>₹15,000</em>. Leave a price empty and the website shows <strong>Price on request</strong>.</p>
      <ul className="divide-y divide-champagne/30 border-y border-champagne/30">
        {list.data!.map((s) => {
          const changed = prices[s._id] !== String(s.startingPrice ?? '');
          return (
            <li key={s._id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl">{String(s.title)}</p>
                <p className="text-sm text-charcoal-muted">{s.published ? 'Visible on website' : 'Hidden'}</p>
              </div>
              <label className="sr-only" htmlFor={`price-${s._id}`}>Starting price for {String(s.title)}</label>
              <input id={`price-${s._id}`} className="field !w-48" placeholder="Price on request" maxLength={40} value={prices[s._id] ?? ''} onChange={(e) => setPrices({ ...prices, [s._id]: e.target.value })} />
              <span className="w-16 text-xs text-champagne-dark">{changed ? 'Unsaved' : ''}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex items-center gap-4">
        <button className="btn-primary" disabled={!dirty.length || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : dirty.length ? `Save ${dirty.length} change${dirty.length === 1 ? '' : 's'}` : 'No changes'}</button>
        {!!dirty.length && <button className="btn-ghost" onClick={() => setPrices(Object.fromEntries(list.data!.map((s) => [s._id, String(s.startingPrice ?? '')])))}>Discard</button>}
      </div>

      {isAdmin && (
        <div className="mt-12">
          <h3 className="display-md !text-2xl">Pricing note</h3>
          <p className="help-text mb-3">Shown under the Services heading on the website.</p>
          <textarea aria-label="Pricing note" rows={2} maxLength={240} className="field resize-none" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn-outline mt-4" disabled={saveNote.isPending || note === (settings.data?.pricingNote ?? '')} onClick={() => saveNote.mutate()}>{saveNote.isPending ? 'Saving…' : 'Save note'}</button>
        </div>
      )}
    </div>
  );
}
