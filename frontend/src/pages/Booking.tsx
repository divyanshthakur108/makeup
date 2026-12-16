import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { faqs } from '@/content/site';
import { api, ApiError } from '@/lib/api';
import { useContact, useServices } from '@/hooks/useContent';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { ContactActions } from '@/components/common/ContactActions';
import { Accordion } from '@/components/common/Accordion';
import { SectionHeading } from '@/components/common/SectionHeading';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  phone: z.string().trim().regex(/^\+?\d[\d\s-]{7,17}$/, 'Enter a valid phone number'),
  email: z.union([z.literal(''), z.email('Enter a valid email address')]).optional(),
  service: z.string().min(1, 'Please choose a service'),
  eventDate: z.string().min(1, 'Please choose your event date'),
  preferredTime: z.union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a valid time')]).optional(),
  location: z.string().trim().max(120).optional(),
  message: z.string().trim().max(1000, 'Please keep it under 1000 characters').optional(),
});
type Values = z.infer<typeof schema>;
type Errors = Partial<Record<keyof Values, string>>;

export default function Booking() {
  usePageTitle('Book Appointment');
  const { site, waLink } = useContact();
  const services = useServices();
  const [params] = useSearchParams();
  const preset = services.find((s) => s.slug === params.get('service'))?.slug ?? '';
  const [v, setV] = useState<Values>({ name: '', phone: '', email: '', service: preset, eventDate: '', preferredTime: '', location: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof Values) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));

  const mutation = useMutation({
    mutationFn: (body: Values) => api('/appointments', { method: 'POST', json: body }),
    onError: (err) => {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fields as Errors);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(v);
    if (!r.success) {
      const next: Errors = {};
      r.error.issues.forEach((i) => {
        const k = i.path[0] as keyof Values;
        next[k] ??= i.message;
      });
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(r.data);
  };

  const serviceTitle = services.find((s) => s.slug === v.service)?.title ?? 'makeup';
  const wa = waLink(`Hello Monia, I'd like to enquire about ${serviceTitle}${v.eventDate ? ` on ${v.eventDate}` : ''}${v.preferredTime ? ` around ${v.preferredTime}` : ''}${v.location ? ` in ${v.location}` : ''}. Is that date available? My name is ${v.name || '[name]'}.`);
  const today = new Date().toISOString().split('T')[0];
  const err = mutation.error;

  return (
    <>
      <PageHero eyebrow="Booking" title="Book your appointment" text="Send a request with your details. Monia reviews it and confirms your date personally. Nothing is booked until she does." image="studio-bridal-application" />
      <section className="section container-luxe">
        <div className="mx-auto max-w-3xl">
          {mutation.isSuccess ? (
            <div className="card bg-blush-light text-center" role="status">
              <h2 className="display-md">Request received. Thank you!</h2>
              <p className="lead mt-4">
                Your appointment is <strong>not confirmed yet</strong>. Monia will review your request and contact you on {v.phone}
                {v.email ? ' or by email' : ''} to confirm availability for {v.eventDate}{v.preferredTime ? ` around ${v.preferredTime}` : ''}.
              </p>
              <p className="mt-4 text-charcoal-soft">For a faster reply, message Monia directly:</p>
              <div className="mt-6 flex flex-col items-center gap-4">
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary">Continue on WhatsApp</a>
                <ContactActions className="justify-center" />
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-x-10 gap-y-8 md:grid-cols-2" aria-label="Appointment request">
              <p className="border-l-2 border-champagne bg-blush-light px-4 py-3 text-sm text-charcoal-soft md:col-span-2">
                This is a <strong>request, not a confirmed booking</strong>. Monia will check her availability and confirm with you by phone, WhatsApp or email.
              </p>
              <Field label="Full name" autoComplete="name" value={v.name} onChange={set('name')} error={errors.name} />
              <Field label="Phone / WhatsApp" type="tel" autoComplete="tel" placeholder="+91" value={v.phone} onChange={set('phone')} error={errors.phone} />
              <Field label="Email (optional)" type="email" autoComplete="email" value={v.email} onChange={set('email')} error={errors.email} />
              <div>
                <label htmlFor="service" className="label">Service</label>
                <select id="service" className={`field ${errors.service ? 'field-error' : ''}`} value={v.service} onChange={set('service')} aria-invalid={!!errors.service}>
                  <option value="">Select a service</option>
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>{s.title}</option>
                  ))}
                  <option value="other">Other</option>
                </select>
                {errors.service && <p className="error-text">{errors.service}</p>}
              </div>
              <Field label="Event date" type="date" min={today} value={v.eventDate} onChange={set('eventDate')} error={errors.eventDate} />
              <Field label="Preferred time (optional)" type="time" value={v.preferredTime} onChange={set('preferredTime')} error={errors.preferredTime} />
              <Field label="Event location (optional)" placeholder="Venue or city" value={v.location} onChange={set('location')} error={errors.location} />
              <div className="md:col-span-2">
                <label htmlFor="message" className="label">Additional requirements (optional)</label>
                <textarea id="message" rows={4} className="field resize-none" placeholder="Tell us about your outfit, the look you love, or any questions." value={v.message} onChange={set('message')} />
                {errors.message && <p className="error-text">{errors.message}</p>}
              </div>
              {mutation.isError && (
                <p role="alert" className="error-text md:col-span-2">
                  {err instanceof ApiError && err.status === 400
                    ? 'Please check the highlighted details and try again.'
                    : err instanceof ApiError && err.status === 429
                      ? err.message
                      : 'We could not send your enquiry right now. Please use WhatsApp or call instead.'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 md:col-span-2">
                <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Sending…' : 'Send request'}</Button>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline">Or WhatsApp {site.phone.display}</a>
              </div>
              <p className="help-text md:col-span-2">
                Your details are used only to respond to your enquiry. See our <Link className="underline" to="/privacy">Privacy Policy</Link>.
              </p>
            </form>
          )}
        </div>
      </section>
      <section className="section bg-ivory-deep">
        <div className="container-luxe max-w-3xl">
          <SectionHeading eyebrow="FAQ" title="Before you book" />
          <Accordion items={faqs.slice(0, 5)} />
        </div>
      </section>
    </>
  );
}
