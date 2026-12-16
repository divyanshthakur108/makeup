import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { adminCall } from './adminApi';
import { Loading, Notice } from './ui';

export interface SettingField { name: string; label: string; help?: string; area?: boolean; type?: 'checkbox' }

/** One group of website settings (they all save through the same settings endpoint). */
export function SettingsGroup({ fields, children, intro }: { fields: SettingField[]; children?: ReactNode; intro?: ReactNode }) {
  const qc = useQueryClient();
  const cur = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api<Record<string, unknown>>('/settings', { cache: 'no-store' }) });
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const v: Record<string, unknown> = draft ?? cur.data ?? {};
  const setV = setDraft;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const changed = !!cur.data && fields.some((f) => v[f.name] !== cur.data![f.name]);

  const save = useMutation({
    mutationFn: () => adminCall('/settings', { method: 'PUT', json: Object.fromEntries(fields.map((f) => [f.name, v[f.name]])) }),
    onSuccess: async () => { setErrors({}); setDraft(null); await qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); await qc.invalidateQueries({ queryKey: ['settings'] }); },
    onError: (e) => setErrors(e instanceof ApiError ? e.fields : {}),
  });
  if (cur.isLoading) return <Loading />;
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6 md:grid-cols-2">
      {intro && <div className="md:col-span-2">{intro}</div>}
      {fields.map((f) =>
        f.type === 'checkbox' ? (
          <label key={f.name} className="flex items-start gap-3 text-sm md:col-span-2">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-[#8F7230]" checked={!!v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.checked })} />
            <span>{f.label}{f.help && <><br /><span className="text-charcoal-muted">{f.help}</span></>}</span>
          </label>
        ) : (
          <div key={f.name} className={f.area ? 'md:col-span-2' : ''}>
            <label className="label" htmlFor={f.name}>{f.label}</label>
            {f.area
              ? <textarea id={f.name} rows={3} className="field resize-none" value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
              : <input id={f.name} className="field" value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />}
            {f.help && !errors[f.name] && <p className="help-text">{f.help}</p>}
            {errors[f.name] && <p className="error-text">{errors[f.name]}</p>}
          </div>
        ),
      )}
      <div className="md:col-span-2">
        {save.isError && <Notice kind="error">{Object.keys(errors).length ? 'Please fix the highlighted fields.' : 'Could not save. Please try again.'}</Notice>}
        <div className="flex items-center gap-4">
          <button className="btn-primary" disabled={save.isPending || !changed}>{save.isPending ? 'Saving…' : 'Save changes'}</button>
          {changed && !save.isPending && <span className="text-sm text-champagne-dark">Unsaved changes</span>}
        </div>
        {children}
      </div>
    </form>
  );
}

export const HOMEPAGE_FIELDS: SettingField[] = [
  { name: 'heroEyebrow', label: 'Small line above the headline' },
  { name: 'heroHeadline', label: 'Main headline', help: 'The last word is shown in gold italics on the homepage.' },
  { name: 'heroSubheadline', label: 'Sub-headline', area: true },
  { name: 'bandHeading', label: 'Feature banner statement', help: 'The large line over the photo in the middle of the page.' },
  { name: 'aboutHeading', label: 'About heading' },
  { name: 'aboutIntro', label: 'About introduction', area: true },
  { name: 'aboutBody', label: 'About details', area: true, help: 'Shown on the About page.' },
  { name: 'ctaHeading', label: 'Booking call-to-action heading' },
  { name: 'demoContent', type: 'checkbox', label: 'Label stock photos as “demonstration photography”', help: 'Turn this off once all demo photos have been replaced with Monia’s own work.' },
];

export const CONTACT_FIELDS: SettingField[] = [
  { name: 'businessName', label: 'Business name' },
  { name: 'tagline', label: 'Tagline' },
  { name: 'description', label: 'Short description', area: true, help: 'Shown in the website footer.' },
  { name: 'phoneDisplay', label: 'Phone (as shown)', help: 'e.g. +91 97801 76249' },
  { name: 'phoneTel', label: 'Phone (for tap-to-call)', help: 'Digits with optional leading +, e.g. +919780176249' },
  { name: 'whatsappNumber', label: 'WhatsApp number', help: 'Digits with country code, no +, e.g. 919780176249' },
  { name: 'whatsappMessage', label: 'WhatsApp starter message' },
  { name: 'email', label: 'Email', help: 'Leave empty to hide' },
  { name: 'address', label: 'Address', help: 'Leave empty to hide' },
  { name: 'hours', label: 'Opening hours', help: 'Leave empty to hide' },
];

export const INSTAGRAM_FIELDS: SettingField[] = [
  { name: 'instagramHandle', label: 'Instagram handle', help: 'e.g. @monia_makeupartist' },
  { name: 'instagramUrl', label: 'Profile link', help: 'Must start with https://' },
];
