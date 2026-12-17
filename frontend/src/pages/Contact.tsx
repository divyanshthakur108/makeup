import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { api, ApiError } from '@/lib/api';
import { useContact } from '@/hooks/useContent';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name'),
    email: z.union([z.literal(''), z.email('Enter a valid email address')]).optional(),
    phone: z.union([z.literal(''), z.string().trim().regex(/^\+?\d[\d\s-]{7,17}$/, 'Enter a valid phone number')]).optional(),
    message: z.string().trim().min(5, 'Please write a short message').max(2000, 'Please keep it under 2000 characters'),
  })
  .refine((v) => v.email || v.phone, { message: 'Add an email or phone number so Monia can reply', path: ['email'] });
type Values = { name: string; email: string; phone: string; message: string };
type Errors = Partial<Record<keyof Values, string>>;

function InquiryForm() {
  const [v, setV] = useState<Values>({ name: '', email: '', phone: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof Values) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));
  const mutation = useMutation({
    mutationFn: (body: Values) => api('/inquiries', { method: 'POST', json: body }),
    onError: (err) => {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fields as Errors);
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(v);
    if (!r.success) {
      const next: Errors = {};
      r.error.issues.forEach((i) => { next[i.path[0] as keyof Values] ??= i.message; });
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(v);
  };

  if (mutation.isSuccess) {
    return (
      <div className="card bg-blush-light text-center" role="status">
        <h3 className="display-md !text-3xl">Thank you, your message is in.</h3>
        <p className="lead mt-3">Monia will reply using the details you shared.</p>
      </div>
    );
  }
  const err = mutation.error;
  return (
    <form onSubmit={submit} noValidate aria-label="Contact form" className="grid gap-x-8 gap-y-6 md:grid-cols-2">
      <Field label="Full name" autoComplete="name" value={v.name} onChange={set('name')} error={errors.name} />
      <Field label="Email" type="email" autoComplete="email" value={v.email} onChange={set('email')} error={errors.email} />
      <Field label="Phone (optional)" type="tel" autoComplete="tel" value={v.phone} onChange={set('phone')} error={errors.phone} />
      <div className="md:col-span-2">
        <label htmlFor="inq-message" className="label">Message</label>
        <textarea id="inq-message" rows={5} className={`field resize-none ${errors.message ? 'field-error' : ''}`} value={v.message} onChange={set('message')} aria-invalid={!!errors.message} />
        {errors.message && <p className="error-text">{errors.message}</p>}
      </div>
      {mutation.isError && (
        <p role="alert" className="error-text md:col-span-2">
          {err instanceof ApiError && err.status === 400 ? 'Please check the highlighted details.' : err instanceof ApiError && err.status === 429 ? err.message : 'We could not send your message right now. Please call or use WhatsApp.'}
        </p>
      )}
      <div className="md:col-span-2">
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Sending…' : 'Send message'}</Button>
      </div>
    </form>
  );
}

export default function Contact() {
  usePageTitle('Contact');
  const { site, telLink, waLink } = useContact();
  const cards = [
    { label: 'Call', value: site.phone.display, href: telLink, cta: 'Call now', ext: false },
    { label: 'WhatsApp', value: 'Message Monia', href: waLink(), cta: 'Open WhatsApp', ext: true },
    { label: 'Instagram', value: site.instagram.handle, href: site.instagram.url, cta: 'Visit profile', ext: true },
    ...(site.email ? [{ label: 'Email', value: site.email, href: `mailto:${site.email}`, cta: 'Send email', ext: false }] : []),
  ];
  return (
    <>
      <PageHero eyebrow="Contact" title="Get in touch" text="The quickest way to reach Monia is by phone or WhatsApp." image="studio-kit" />
      <section className="section container-luxe">
        <div className={`mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-2 ${cards.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {cards.map((c, i) => (
            <Reveal key={c.label} delay={i * 0.08}>
              <a href={c.href} {...(c.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="card block h-full text-center">
                <p className="eyebrow">{c.label}</p>
                <p className="mt-3 break-words font-display text-2xl">{c.value}</p>
                <p className="mt-5 text-xs uppercase tracking-luxe text-charcoal-soft underline decoration-champagne underline-offset-8">{c.cta}</p>
              </a>
            </Reveal>
          ))}
        </div>
        {(site.address || site.hours) && (
          <div className="mx-auto mt-12 max-w-xl text-center text-charcoal-soft">
            {site.address && <p>{site.address}</p>}
            {site.hours && <p className="mt-2">{site.hours}</p>}
          </div>
        )}

        <div className="mx-auto mt-20 max-w-3xl">
          <div className="mb-8 text-center">
            <p className="eyebrow">Send a message</p>
            <h2 className="display-md mt-3">Questions before you book?</h2>
            <div className="gold-rule mx-auto mt-5" />
          </div>
          <InquiryForm />
        </div>

        <div className="mt-20 text-center">
          <p className="lead">Ready to reserve your date?</p>
          <Link to="/booking" className="btn-primary mt-6">Book Appointment</Link>
        </div>
      </section>
    </>
  );
}
