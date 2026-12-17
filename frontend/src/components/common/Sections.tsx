import { Link } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { about } from '@/content/site';
import { ContactActions } from './ContactActions';
import { useServices, usePortfolio, useSite, useTestimonials } from '@/hooks/useContent';
import { fadeUp, stagger } from '@/lib/motion';
import { Photo } from './Photo';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';
import { SplitText } from './SplitText';
import { ParallaxBand } from './ParallaxBand';
import { Bloom } from './Bloom';

export function Marquee() {
  const services = useServices();
  const words = services.map((s) => s.title.replace(' Makeup', ''));
  const row = [...words, ...words];
  return (
    <div className="overflow-hidden border-y border-champagne/30 bg-ivory py-5" aria-hidden>
      <div className="marquee flex w-max gap-12 whitespace-nowrap font-display text-2xl italic text-charcoal-soft md:text-3xl">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="flex items-center gap-12">
            {w}
            <Bloom className="h-5 w-5 text-champagne" opacity={0.9} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function ServicesGrid({ featuredOnly = true }: { featuredOnly?: boolean }) {
  const services = useServices();
  const list = featuredOnly ? services.filter((s) => s.featured) : services;
  return (
    <motion.div variants={stagger(0.12)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
      {list.map((s, i) => (
        <motion.div key={s.slug} variants={fadeUp} className={i % 2 ? 'lg:mt-12' : ''}>
          <Link to={`/booking?service=${s.slug}`} className="tap group block">
            <Photo slot={s.image} src={s.imageUrl} alt={s.title} ratio="3/4" tone={i} reveal="none" sizes="(min-width:1024px) 25vw, 50vw" />
            <div className="pt-4 text-center md:pt-5">
              <h3 className="font-display text-xl transition-colors duration-500 group-hover:text-champagne-dark md:text-2xl">{s.title}</h3>
              <p className="mt-1 text-sm text-charcoal-soft">{s.short}</p>
              <span className="mx-auto mt-3 block h-px w-8 bg-champagne transition-all duration-500 ease-luxe group-hover:w-16" />
            </div>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

export function PortfolioPreview() {
  const all = usePortfolio();
  const items = [...all.filter((p) => p.featured), ...all.filter((p) => !p.featured)].slice(0, 6);
  const ratios = ['4/5', '1/1', '3/4', '3/4', '4/5', '1/1'];
  return (
    <motion.div variants={stagger(0.1)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} className="grid grid-cols-2 items-start gap-3 md:grid-cols-3 md:gap-5">
      {items.map((p, i) => (
        <motion.div key={p.id} variants={fadeUp} className={i === 1 || i === 4 ? 'md:mt-10' : ''}>
          <Link to="/portfolio" className="tap group relative block">
            <span className="sr-only">View portfolio: </span>
            <Photo slot={p.slot} src={p.src} alt={p.alt} ratio={ratios[i]} reveal="none" demo sizes="(min-width:768px) 33vw, 50vw" />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-charcoal/70 to-transparent p-4 text-xs uppercase tracking-luxe text-ivory opacity-0 transition duration-500 ease-luxe group-hover:translate-y-0 group-hover:opacity-100">
              {p.category}
            </span>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

export function ExperienceBand() {
  const site = useSite();
  return (
    <ParallaxBand slot="studio-getting-ready" className="on-dark py-28 md:py-44" overlay="from-charcoal/85 via-charcoal/70 to-charcoal/85">
      <div className="container-luxe text-center">
        <Reveal><p className="eyebrow !text-champagne-light">The Monia approach</p></Reveal>
        <SplitText className="display-lg mx-auto mt-4 max-w-3xl !text-ivory" accent={['you,', 'luminous.']}>{site.home.bandHeading}</SplitText>
        <Reveal delay={0.2}><Link to="/about" className="btn-outline mt-10 !border-ivory !text-ivory hover:!bg-ivory hover:!text-charcoal">Our philosophy</Link></Reveal>
      </div>
    </ParallaxBand>
  );
}

export function AboutTeaser() {
  const { about: copy } = useSite();
  return (
    <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
      <div className="relative mx-auto w-full max-w-md">
        <Photo slot={about.image} alt="A professional makeup kit laid out on a vanity" ratio="4/5" demo parallax={4} className="arch" sizes="(min-width:768px) 40vw, 90vw" />
        <div className="pointer-events-none absolute -bottom-4 -right-4 -z-10 h-full w-full arch border border-champagne/50" />
      </div>
      <Reveal delay={0.1}>
        <p className="eyebrow">About Monia</p>
        <h2 className="display-lg mt-3">{copy.heading}</h2>
        <div className="gold-rule mt-6" />
        <p className="lead mt-6">{copy.intro}</p>
        <p className="mt-4 text-charcoal-soft">{copy.body[0]}</p>
        <Link to="/about" className="btn-outline mt-8">Read Monia’s story</Link>
      </Reveal>
    </div>
  );
}

export function Testimonials() {
  const testimonials = useTestimonials();
  const site = useSite();
  return (
    <section className="section bg-blush-light defer-paint">
      <div className="container-luxe">
        <SectionHeading eyebrow="Kind words" title="Client testimonials" />
        {testimonials.length ? (
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <Reveal key={t.name}>
                <figure className="card h-full bg-ivory">
                  <blockquote className="font-display text-xl italic leading-relaxed">“{t.quote}”</blockquote>
                  <figcaption className="mt-6 text-xs uppercase tracking-luxe text-champagne-dark">{t.name}{t.occasion ? ` · ${t.occasion}` : ''}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <div className="mx-auto max-w-xl text-center">
              <Bloom className="mx-auto mb-6 w-16 text-champagne" />
              <p className="font-display text-2xl italic text-charcoal-soft">Client stories will be shared here soon.</p>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-6">See recent work on Instagram</a>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}

/**
 * A curated gallery that links to the Instagram profile. A live feed needs Instagram API credentials
 * (a professional account plus a Meta app token), so until those exist we show hand-picked portfolio photos.
 */
export function InstagramSection() {
  const site = useSite();
  const all = usePortfolio();
  const tiles = [...all.filter((p) => p.featured), ...all.filter((p) => !p.featured)].slice(0, 6);
  return (
    <section className="section defer-paint">
      <div className="container-luxe">
        <SectionHeading eyebrow="Instagram" title={site.instagram.handle} text="A few favourite looks. See the latest work and behind-the-scenes moments on Instagram." />
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
          {tiles.map((t, i) => (
            <Reveal key={t.id} delay={i * 0.05}>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="tap block">
                <span className="sr-only">Open {site.instagram.handle} on Instagram: </span>
                <Photo slot={t.slot} src={t.src} alt={t.alt} ratio="1/1" tone={i + 1} reveal="none" demo={site.demoContent} sizes="(min-width:768px) 16vw, 33vw" />
              </a>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 text-center"><a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-outline">Follow on Instagram</a></div>
      </div>
    </section>
  );
}

export function BookingCta({ dark = true }: { dark?: boolean }) {
  const site = useSite();
  const inner = (
    <div className="container-luxe py-24 text-center md:py-36">
      <Reveal>
        <p className={`eyebrow ${dark ? '!text-champagne-light' : ''}`}>Reserve your date</p>
        <SplitText className={`display-lg mx-auto mt-3 max-w-2xl ${dark ? '!text-ivory' : ''}`}>{site.home.ctaHeading}</SplitText>
        <Link to="/booking" className="btn-gold mt-10">Book Appointment</Link>
        <p className={`mx-auto mt-6 max-w-md text-sm ${dark ? 'text-ivory/70' : 'text-charcoal-muted'}`}>Send a request and Monia confirms your date personally. Prefer to talk?</p>
        <ContactActions dark={dark} className="mt-4 justify-center" />
      </Reveal>
    </div>
  );
  return dark ? <ParallaxBand slot="studio-bridal-application" overlay="from-charcoal/85 via-charcoal/75 to-charcoal/90">{inner}</ParallaxBand> : <section className="bg-blush">{inner}</section>;
}
