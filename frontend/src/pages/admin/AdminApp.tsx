import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { usePageTitle } from '@/hooks/usePageTitle';
import { clearToken, errMessage, getToken, setToken, type Row } from './adminApi';
import { Badge, ConfirmDialog, Loading, Toaster } from './ui';
import { ResourceManager, type ResourceDef } from './Resource';
import { Inbox } from './Inbox';
import { Overview } from './Overview';
import { BookingCalendar } from './Calendar';
import { Pricing } from './Pricing';
import { MediaLibrary, SiteImages } from './MediaLibrary';
import { CONTACT_FIELDS, HOMEPAGE_FIELDS, INSTAGRAM_FIELDS, SettingsGroup } from './Settings';
import { Account, Users } from './Users';

const imageOf = (r: Row) => {
  const m = r.media as { url?: string } | null;
  if (m?.url) return m.url;
  return r.imageSlot ? `/images/${String(r.imageSlot)}-480.webp` : '';
};

const SERVICES: ResourceDef = {
  path: '/services', label: 'Service', plural: 'Services', publicKeys: ['services'],
  defaults: { title: '', short: '', description: '', startingPrice: '', featured: false, published: true, order: 0, imageSlot: '', media: '' },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'short', label: 'One-line summary', type: 'text' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'startingPrice', label: 'Starting price (optional)', type: 'text', help: 'Leave empty to show “Price on request”.' },
    { name: 'media', label: 'Photo', type: 'image' },
    { name: 'order', label: 'Display order', type: 'number', help: 'Lower numbers appear first.' },
    { name: 'featured', label: 'Feature on the homepage', type: 'checkbox' },
    { name: 'published', label: 'Show on the website', type: 'checkbox' },
  ],
  summary: (r) => ({ title: String(r.title), subtitle: String(r.startingPrice ? `From ${String(r.startingPrice)} · ${String(r.short || '')}` : r.short || ''), thumb: imageOf(r), badges: r.featured ? <Badge tone="gold">Featured</Badge> : null }),
};

const CATEGORIES: ResourceDef = {
  path: '/categories', label: 'Category', plural: 'Categories', publicKeys: ['categories', 'portfolio'],
  defaults: { name: '', order: 0 },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'order', label: 'Display order', type: 'number' },
  ],
  summary: (r) => ({ title: String(r.name), subtitle: `/${String(r.slug)}` }),
};

const PORTFOLIO: ResourceDef = {
  path: '/portfolio', label: 'Portfolio image', plural: 'Portfolio', publicKeys: ['portfolio', 'categories'],
  defaults: { title: '', alt: '', category: '', imageSlot: '', media: '', featured: false, published: true, order: 0 },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', required: true, optionsFrom: { path: '/categories', label: 'name' } },
    { name: 'media', label: 'Photo', type: 'image' },
    { name: 'alt', label: 'Description for screen readers', type: 'text' },
    { name: 'order', label: 'Display order', type: 'number' },
    { name: 'featured', label: 'Feature on the homepage', type: 'checkbox' },
    { name: 'published', label: 'Show on the website', type: 'checkbox' },
  ],
  summary: (r) => ({ title: String(r.title), subtitle: String((r.category as Row | null)?.name ?? ''), thumb: imageOf(r), badges: r.featured ? <Badge tone="gold">Featured</Badge> : null }),
};

const TESTIMONIALS: ResourceDef = {
  path: '/testimonials', label: 'Testimonial', plural: 'Testimonials', publicKeys: ['testimonials'],
  defaults: { name: '', occasion: '', quote: '', rating: 5, published: false, order: 0 },
  fields: [
    { name: 'name', label: 'Client name', type: 'text', required: true },
    { name: 'occasion', label: 'Occasion (optional)', type: 'text', placeholder: 'e.g. Bridal makeup' },
    { name: 'quote', label: 'What they said', type: 'textarea', required: true, help: 'Only add real testimonials, with the client’s permission.' },
    { name: 'rating', label: 'Rating (1–5)', type: 'number' },
    { name: 'order', label: 'Display order', type: 'number' },
    { name: 'published', label: 'Show on the website', type: 'checkbox' },
  ],
  summary: (r) => ({ title: String(r.name), subtitle: String(r.quote) }),
};

interface Tab { id: string; label: string; group: string; adminOnly?: boolean }
const TABS: Tab[] = [
  { id: 'overview', label: 'Overview', group: 'Dashboard' },
  { id: 'appointments', label: 'Appointments', group: 'Bookings' },
  { id: 'calendar', label: 'Booking calendar', group: 'Bookings' },
  { id: 'inquiries', label: 'Messages', group: 'Bookings' },
  { id: 'services', label: 'Services', group: 'Content' },
  { id: 'pricing', label: 'Pricing', group: 'Content' },
  { id: 'portfolio', label: 'Portfolio', group: 'Content' },
  { id: 'categories', label: 'Categories', group: 'Content' },
  { id: 'testimonials', label: 'Testimonials', group: 'Content' },
  { id: 'media', label: 'Photo library', group: 'Photos' },
  { id: 'site-images', label: 'Demo photos', group: 'Photos' },
  { id: 'homepage', label: 'Homepage text', group: 'Website', adminOnly: true },
  { id: 'contact', label: 'Contact details', group: 'Website', adminOnly: true },
  { id: 'instagram', label: 'Instagram', group: 'Website', adminOnly: true },
  { id: 'users', label: 'Team', group: 'Account', adminOnly: true },
  { id: 'account', label: 'My profile', group: 'Account' },
];

function Login({ onDone }: { onDone: () => void }) {
  const [err, setErr] = useState('');
  const login = useMutation({
    mutationFn: (body: { email: string; password: string }) => api<{ token: string }>('/auth/login', { method: 'POST', json: body }),
    onSuccess: (d) => { setToken(d.token); onDone(); },
    onError: (e) => setErr(errMessage(e)),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErr('');
    login.mutate({ email: String(f.get('email')), password: String(f.get('password')) });
  };
  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-5">
      <h2 className="display-md text-center !text-3xl">Sign in</h2>
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn-primary w-full" disabled={login.isPending}>{login.isPending ? 'Signing in…' : 'Sign in'}</button>
      <p className="text-center text-xs text-charcoal-muted">Admin area. Authorised staff only.</p>
    </form>
  );
}

function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const [params, setParams] = useSearchParams();
  const [confirmOut, setConfirmOut] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => { navRef.current?.querySelector('[aria-current=page]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [params]);
  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => api<Row & { role: string }>('/auth/me', { token: getToken() }), retry: false });
  useEffect(() => { if (me.isError) onSignOut(); }, [me.isError, onSignOut]);
  if (me.isLoading || !me.data) return <Loading />;
  const isAdmin = me.data.role === 'admin';
  const tabs = TABS.filter((t) => !t.adminOnly || isAdmin);
  const tab = tabs.find((t) => t.id === params.get('tab')) ?? tabs[0]!;
  const go = (id: string) => { setParams({ tab: id }); window.scrollTo({ top: 0 }); };
  const groups = [...new Set(tabs.map((t) => t.group))];

  return (
    <div className="admin-ui grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <p className="mb-1 truncate text-sm">{String(me.data.name || me.data.email)}</p>
        <p className="mb-4"><Badge tone={isAdmin ? 'gold' : 'plain'}>{me.data.role}</Badge></p>
        <nav ref={navRef} aria-label="Admin sections" className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 pb-2 md:-mx-10 md:px-10 lg:mx-0 lg:block lg:space-y-5 lg:overflow-visible lg:px-0 lg:pb-0">
          {groups.map((g) => (
            <div key={g} className="contents lg:block">
              <p className="eyebrow mb-2 hidden !text-[10px] lg:block">{g}</p>
              <ul className="contents lg:block lg:space-y-1">
                {tabs.filter((t) => t.group === g).map((t) => (
                  <li key={t.id}><button onClick={() => go(t.id)} aria-current={t.id === tab.id ? 'page' : undefined} className={`min-h-11 shrink-0 whitespace-nowrap border px-4 text-left text-sm lg:min-h-0 lg:border-0 lg:px-0 lg:py-1 ${t.id === tab.id ? 'border-charcoal bg-charcoal font-medium text-ivory lg:bg-transparent lg:text-champagne-dark lg:underline lg:underline-offset-4' : 'border-champagne/40 text-charcoal-soft hover:text-charcoal'}`}>{t.label}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <button onClick={() => setConfirmOut(true)} className="btn-ghost mt-6 !px-0">Sign out</button>
        {confirmOut && <ConfirmDialog title="Sign out?" message="You will need to sign in again to manage the website." confirmLabel="Sign out" onCancel={() => setConfirmOut(false)} onConfirm={onSignOut} />}
      </aside>
      <div className="min-w-0">
        <h2 className="display-md mb-6 !text-4xl">{tab.label}</h2>
        {tab.id === 'overview' && <Overview go={go} />}
        {tab.id === 'appointments' && <Inbox kind="appointments" />}
        {tab.id === 'calendar' && <BookingCalendar openAppointments={() => go('appointments')} />}
        {tab.id === 'inquiries' && <Inbox kind="inquiries" />}
        {tab.id === 'services' && <ResourceManager def={SERVICES} />}
        {tab.id === 'pricing' && <Pricing isAdmin={isAdmin} />}
        {tab.id === 'portfolio' && <ResourceManager def={PORTFOLIO} />}
        {tab.id === 'categories' && <ResourceManager def={CATEGORIES} />}
        {tab.id === 'testimonials' && <ResourceManager def={TESTIMONIALS} />}
        {tab.id === 'media' && <MediaLibrary />}
        {tab.id === 'site-images' && <SiteImages />}
        {tab.id === 'homepage' && (
          <SettingsGroup fields={HOMEPAGE_FIELDS} intro={<p className="text-charcoal-soft">These texts appear on the homepage and About page. To change the main photo, go to <button type="button" className="underline" onClick={() => go('site-images')}>Demo photos</button> and replace “hero-bridal-red”.</p>} />
        )}
        {tab.id === 'contact' && <SettingsGroup fields={CONTACT_FIELDS} />}
        {tab.id === 'instagram' && <SettingsGroup fields={INSTAGRAM_FIELDS} />}
        {tab.id === 'users' && <Users meId={me.data._id} />}
        {tab.id === 'account' && <Account />}
      </div>
    </div>
  );
}

export default function AdminApp() {
  usePageTitle('Admin', { noindex: true });
  const qc = useQueryClient();
  const [signedIn, setSignedIn] = useState(!!getToken());
  const signOut = () => { clearToken(); qc.removeQueries({ queryKey: ['admin'] }); setSignedIn(false); };
  useEffect(() => {
    const h = () => setSignedIn(false);
    window.addEventListener('admin-signout', h);
    return () => window.removeEventListener('admin-signout', h);
  }, []);
  return (
    <section className="section container-luxe">
      <Toaster />
      <h1 className="display-lg mb-10 text-center">Dashboard</h1>
      {signedIn ? <Dashboard onSignOut={signOut} /> : <Login onDone={() => setSignedIn(true)} />}
    </section>
  );
}
