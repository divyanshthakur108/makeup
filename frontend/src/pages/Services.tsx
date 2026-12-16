import { Link } from 'react-router-dom';
import { services } from '@/content/site';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Photo } from '@/components/common/Photo';
import { Reveal } from '@/components/common/Reveal';
import { BookingCta } from '@/components/common/Sections';

export default function Services() {
  usePageTitle('Services');
  return (
    <>
      <PageHero eyebrow="Services" title="Makeup & hair" text="Every look is tailored to you. Pricing is personal, so share your plans and receive a quote." />
      <section className="section container-luxe space-y-20 md:space-y-28">
        {services.map((s, i) => (
          <article key={s.slug} id={s.slug} className="grid scroll-mt-28 items-center gap-8 md:grid-cols-2 md:gap-20">
            <Reveal>
              <div className={i % 2 ? 'md:order-2' : ''}>
                <Photo src={s.image} alt={s.title} ratio="5/4" tone={i} label={s.title} />
              </div>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="eyebrow">{String(i + 1).padStart(2, '0')}</p>
              <h2 className="display-md mt-2">{s.title}</h2>
              <div className="gold-rule mt-5" />
              <p className="lead mt-5">{s.description}</p>
              <p className="mt-4 text-sm uppercase tracking-luxe text-champagne-dark">{s.startingPrice ? `From ${s.startingPrice}` : 'Price on request'}</p>
              <Link to={`/booking?service=${s.slug}`} className="btn-primary mt-8">Enquire about {s.title.split(' ')[0]}</Link>
            </Reveal>
          </article>
        ))}
      </section>
      <BookingCta dark={false} />
    </>
  );
}
