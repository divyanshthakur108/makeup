import { Link } from 'react-router-dom';
import { site } from '@/content/site';
import { telLink, waLink } from '@/lib/contact';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';

export default function Contact() {
  usePageTitle('Contact');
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
        <div className={`mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 ${cards.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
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
        <div className="mt-16 text-center">
          <p className="lead">Ready to reserve your date?</p>
          <Link to="/booking" className="btn-primary mt-6">Book Appointment</Link>
        </div>
      </section>
    </>
  );
}
