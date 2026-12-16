import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { adminCall, errMessage } from './adminApi';
import { Loading, Notice } from './ui';

const FIELDS: { name: string; label: string; help?: string; area?: boolean }[] = [
  { name: 'businessName', label: 'Business name' },
  { name: 'tagline', label: 'Tagline' },
  { name: 'description', label: 'Short description', area: true },
  { name: 'heroHeadline', label: 'Homepage headline' },
  { name: 'heroSubheadline', label: 'Homepage sub-headline', area: true },
  { name: 'phoneDisplay', label: 'Phone (as shown)', help: 'e.g. +91 97801 76249' },
  { name: 'phoneTel', label: 'Phone (for tap-to-call)', help: 'Digits with optional leading +, e.g. +919780176249' },
  { name: 'whatsappNumber', label: 'WhatsApp number', help: 'Digits with country code, no +, e.g. 919780176249' },
  { name: 'whatsappMessage', label: 'WhatsApp starter message' },
  { name: 'email', label: 'Email', help: 'Leave empty to hide' },
  { name: 'address', label: 'Address', help: 'Leave empty to hide' },
  { name: 'hours', label: 'Opening hours', help: 'Leave empty to hide' },
  { name: 'instagramHandle', label: 'Instagram handle' },
  { name: 'instagramUrl', label: 'Instagram link', help: 'Must start with https://' },
];

export function SettingsForm() {
  const qc = useQueryClient();
  const cur = useQuery({ queryKey: ['settings'], queryFn: () => api<Record<string, unknown>>('/settings') });
  const [v, setV] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  useEffect(() => { if (cur.data) setV(cur.data); }, [cur.data]);
  const save = useMutation({
    mutationFn: () => adminCall('/settings', { method: 'PUT', json: Object.fromEntries([...FIELDS.map((f) => f.name), 'demoContent'].map((k) => [k, v[k]])) }),
    onSuccess: async () => { setErrors({}); setOk(true); await qc.invalidateQueries({ queryKey: ['settings'] }); },
    onError: (e) => { setOk(false); setErrors(e instanceof ApiError ? e.fields : {}); },
  });
  if (cur.isLoading) return <Loading />;
  const submit = (e: FormEvent) => { e.preventDefault(); setOk(false); save.mutate(); };
  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6 md:grid-cols-2">
      {FIELDS.map((f) => (
        <div key={f.name} className={f.area ? 'md:col-span-2' : ''}>
          <label className="label" htmlFor={f.name}>{f.label}</label>
          {f.area
            ? <textarea id={f.name} rows={2} className="field resize-none" value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
            : <input id={f.name} className="field" value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />}
          {f.help && !errors[f.name] && <p className="help-text">{f.help}</p>}
          {errors[f.name] && <p className="error-text">{errors[f.name]}</p>}
        </div>
      ))}
      <label className="flex items-start gap-3 text-sm md:col-span-2">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[#8F7230]" checked={!!v.demoContent} onChange={(e) => setV({ ...v, demoContent: e.target.checked })} />
        <span>Label stock photos as “demonstration photography”<br /><span className="text-charcoal-muted">Turn this off once all demo photos have been replaced with Monia’s own work.</span></span>
      </label>
      <div className="md:col-span-2">
        {ok && <Notice>Settings saved. The website now shows the new details.</Notice>}
        {save.isError && <Notice kind="error">{Object.keys(errors).length ? 'Please fix the highlighted fields.' : errMessage(save.error)}</Notice>}
        <button className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save settings'}</button>
      </div>
    </form>
  );
}
