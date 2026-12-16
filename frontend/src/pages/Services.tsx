import { Link } from 'react-router-dom';
import { useServices } from '@/hooks/useContent';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Photo } from '@/components/common/Photo';
import { Reveal } from '@/components/common/Reveal';
import { SplitText } from '@/components/common/SplitText';
import { BookingCta } from '@/components/common/Sections';

export default function Services() {
  usePageTitle('Services');
  const services = useServices();
  return (
    <>
      <PageHero eyebrow="Services" title="Makeup & hair" text="Every look is tailored to you. Pricing is personal, so share your plans and receive a quote." />
      <section className="section container-luxe space-y-24 md:space-y-36">
        {services.map((s, i) => (
          <article key={s.slug} id={s.slug} className="grid scroll-mt-28 items-center gap-8 md:grid-cols-2 md:gap-20">
            <div className={`mx-auto w-full max-w-md ${i % 2 ? 'md:order-2' : ''}`}>
              <Photo slot={s.image} src={s.imageUrl} alt={s.title} ratio="4/5" tone={i} label={s.title} demo parallax={3} className={i % 2 ? 'rounded-t-[10rem]' : 'rounded-b-[10rem]'} sizes="(min-width:768px) 40vw, 90vw" />
            </div>
            <div>
              <Reveal><p className="eyebrow">{String(i + 1).padStart(2, '0')}</p></Reveal>
              <SplitText className="display-md mt-2">{s.title}</SplitText>
              <Reveal delay={0.15}>
                <div className="gold-rule mt-5" />
                <p className="lead mt-5">{s.description}</p>
                <p className="mt-4 text-sm uppercase tracking-luxe text-champagne-dark">{s.startingPrice ? `From ${s.startingPrice}` : 'Price on request'}</p>
                <Link to={`/booking?service=${s.slug}`} className="btn-primary mt-8">Enquire about {s.title.split(' ')[0]}</Link>
              </Reveal>
            </div>
          </article>
        ))}
      </section>
      <BookingCta dark={false} />
    </>
  );
}
