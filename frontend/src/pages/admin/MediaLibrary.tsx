import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { manifest } from '@/components/common/Photo';
import { adminCall, errMessage, qs, type Row } from './adminApi';
import { DeleteButton, Loading, Modal, Notice, Pager } from './ui';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';

function useUpload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, alt }: { file: File; alt?: string }) => {
      const form = new FormData();
      form.append('image', file);
      if (alt) form.append('alt', alt);
      return adminCall<Row>('/media', { method: 'POST', form });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'media'] }),
  });
}

/** Full media library: upload, browse, delete. */
export function MediaLibrary({ onPick }: { onPick?: (m: Row) => void }) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [alt, setAlt] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const list = useQuery({ queryKey: ['admin', 'media', page], queryFn: () => adminCall<Row[]>(`/media${qs({ page, limit: 12 })}`), placeholderData: (p) => p });
  const [editing, setEditing] = useState<Row | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const saveAlt = useMutation({
    mutationFn: () => adminCall(`/media/${editing!._id}`, { method: 'PUT', json: { alt: editAlt } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['admin', 'media'] }); setEditing(null); },
  });
  const upload = useUpload();
  const del = useMutation({
    mutationFn: (id: string) => adminCall(`/media/${id}`, { method: 'DELETE' }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['admin', 'media'] }); setMsg({ kind: 'ok', text: 'Image deleted.' }); },
    onError: (e) => setMsg({ kind: 'error', text: errMessage(e) }),
  });

  const onFile = (file?: File) => {
    if (!file) return;
    setMsg(null);
    upload.mutate({ file, alt }, {
      onSuccess: () => { setAlt(''); setMsg({ kind: 'ok', text: 'Uploaded.' }); if (fileRef.current) fileRef.current.value = ''; },
      onError: (e) => setMsg({ kind: 'error', text: errMessage(e) }),
    });
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="media-alt" className="label">Description (alt text, optional)</label>
          <input id="media-alt" className="field" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe the photo for screen readers" />
        </div>
        <label className={`btn-primary cursor-pointer ${upload.isPending ? 'opacity-60' : ''}`}>
          {upload.isPending ? 'Uploading…' : 'Upload image'}
          <input ref={fileRef} type="file" accept={ACCEPT} className="sr-only" disabled={upload.isPending} onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </div>
      <p className="help-text mb-4">JPG, PNG, WebP or AVIF · at least 200 × 200 px · up to 8 MB. Photos are optimised automatically.</p>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {list.isLoading ? <Loading /> : (
        <>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {list.data?.data.map((m) => (
              <li key={m._id} className="card !p-3">
                <div className="aspect-[4/5] overflow-hidden bg-blush-light"><img src={String(m.url)} alt={String(m.alt || m.originalName)} loading="lazy" className="h-full w-full object-cover" /></div>
                <p className="mt-2 truncate text-sm" title={String(m.originalName)}>{String(m.originalName) || 'Image'}</p>
                <p className="text-xs text-charcoal-muted">{String(m.width)}×{String(m.height)} · {Math.round(Number(m.size) / 1024)} KB</p>
                <div className="mt-2 flex items-center justify-between">
                  {onPick ? <button className="text-sm underline" onClick={() => onPick(m)}>Use this</button> : <button className="text-sm underline" onClick={() => { setEditing(m); setEditAlt(String(m.alt ?? '')); }}>Edit</button>}
                  <DeleteButton what={String(m.originalName) || 'this image'} disabled={del.isPending} onConfirm={() => del.mutate(m._id)} />
                </div>
              </li>
            ))}
          </ul>
          {list.data?.data.length === 0 && <p className="py-10 text-center text-charcoal-muted">No uploads yet. Upload your first photo above.</p>}
          <Pager meta={list.data?.meta} onPage={setPage} />
        </>
      )}
      {editing && (
        <Modal title="Edit image" onClose={() => setEditing(null)} z={130}>
          <img src={String(editing.url)} alt="" className="mb-4 max-h-64 w-auto" />
          <label className="label" htmlFor="edit-alt">Description (alt text)</label>
          <input id="edit-alt" className="field" maxLength={200} value={editAlt} onChange={(e) => setEditAlt(e.target.value)} />
          <p className="help-text">Read aloud by screen readers and used by search engines.</p>
          <div className="mt-6 flex gap-3"><button className="btn-primary" disabled={saveAlt.isPending} onClick={() => saveAlt.mutate()}>{saveAlt.isPending ? 'Saving…' : 'Save'}</button><button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button></div>
        </Modal>
      )}
    </div>
  );
}

/** Field control used inside forms: shows the current image and opens the library to pick another. */
export function ImagePicker({ value, slot, onChange }: { value: string; slot: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const current = useQuery({
    queryKey: ['admin', 'media-one', value],
    queryFn: async () => (await adminCall<Row[]>(`/media?limit=100`)).data.find((m) => m._id === value) ?? null,
    enabled: !!value,
  });
  const preview = current.data ? String(current.data.url) : !value && slot && manifest[slot] ? `/images/${slot}-480.webp` : '';
  return (
    <div className="flex items-center gap-4">
      <div className="h-24 w-20 shrink-0 overflow-hidden bg-blush-light">{preview && <img src={preview} alt="" className="h-full w-full object-cover" />}</div>
      <div className="space-y-2 text-sm">
        <p className="text-charcoal-muted">{value ? 'Your uploaded photo' : slot ? 'Built-in demo photo' : 'No image chosen'}</p>
        <div className="flex gap-4"><button type="button" className="underline" onClick={() => setOpen(true)}>Choose from library</button>{value && <button type="button" className="underline" onClick={() => onChange('')}>Remove</button>}</div>
      </div>
      {open && (
        <Modal title="Choose an image" onClose={() => setOpen(false)}>
          <MediaLibrary onPick={(m) => { onChange(m._id); setOpen(false); }} />
        </Modal>
      )}
    </div>
  );
}

/** Replace / restore the built-in demo photos (slots) used across the site. */
export function SiteImages() {
  const qc = useQueryClient();
  const overrides = useQuery({ queryKey: ['site-images'], queryFn: async () => (await (await fetch('/api/images', { cache: 'no-store' })).json()).data as Record<string, { url: string }> });
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const run = async (slot: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(slot); setMsg(null);
    try { await fn(); await qc.invalidateQueries({ queryKey: ['site-images'] }); setMsg({ kind: 'ok', text: ok }); }
    catch (e) { setMsg({ kind: 'error', text: errMessage(e) }); }
    finally { setBusy(''); }
  };
  const replace = (slot: string, file?: File) => {
    if (!file) return;
    const form = new FormData(); form.append('image', file);
    void run(slot, () => adminCall(`/images/${slot}`, { method: 'PUT', form }), `Replaced “${slot}”.`);
  };
  return (
    <div>
      <p className="mb-6 text-charcoal-soft">These are the built-in demo photos. Replace any of them with your own and the website updates straight away. “Restore original” brings the demo photo back.</p>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
        {Object.entries(manifest).map(([slot, m]) => {
          const o = overrides.data?.[slot];
          return (
            <li key={slot} className="card !p-3">
              <div className="aspect-[4/5] overflow-hidden bg-blush-light"><img src={o?.url ?? `/images/${slot}-480.webp`} alt={m.alt} loading="lazy" className="h-full w-full object-cover" /></div>
              <p className="mt-3 truncate text-sm font-medium" title={slot}>{slot}</p>
              <p className="text-xs text-charcoal-muted">{o ? 'Your photo' : 'Demo photo'}</p>
              <label className={`btn-outline mt-3 !w-full cursor-pointer !px-3 !py-2 text-center ${busy === slot ? 'opacity-50' : ''}`}>
                {busy === slot ? 'Working…' : 'Replace'}
                <input type="file" accept={ACCEPT} className="sr-only" disabled={!!busy} onChange={(e) => { replace(slot, e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {o && <button className="mt-2 w-full text-xs underline" disabled={!!busy} onClick={() => run(slot, () => adminCall(`/images/${slot}`, { method: 'DELETE' }), `Restored the original for “${slot}”.`)}>Restore original</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
