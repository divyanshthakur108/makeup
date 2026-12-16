import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { about, instagramTiles, portfolio, services, site, testimonials } from '@/content/site';
import { fadeUp, stagger } from '@/lib/motion';
import { Photo } from './Photo';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';
import { Bloom } from './Bloom';

export function ServicesGrid({ featuredOnly = true }: { featuredOnly?: boolean }) {
  const list = featuredOnly ? services.filter((s) => s.featured) : services;
  return (
    <motion.div variants={stagger(0.12)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
      {list.map((s, i) => (
        <motion.div key={s.slug} variants={fadeUp}>
          <Link to={`/booking?service=${s.slug}`} className="group block">
            <Photo src={s.image} alt={s.title} ratio="4/5" tone={i} />
            <div className="pt-4 text-center md:pt-5">
              <h3 className="font-display text-xl transition-colors md:text-2xl group-hover:text-champagne-dark">{s.title}</h3>
              <p className="mt-1 text-sm text-charcoal-soft">{s.short}</p>
            </div>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

export function PortfolioPreview() {
  const items = portfolio.slice(0, 6);
  return (
    <motion.div variants={stagger(0.08)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
      {items.map((p, i) => (
        <motion.div key={p.id} variants={fadeUp}>
          <Link to="/portfolio" aria-label={`${p.title} - view portfolio`}>
            <Photo src={p.src} alt={p.alt} ratio={i % 3 === 1 ? '4/5' : '1/1'} tone={i} label={p.category} />
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

export function AboutTeaser() {
  return (
    <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
      <Reveal>
        <Photo src={about.image} alt="Portrait of Monia" ratio="4/5" tone={2} label="Portrait of Monia" className="mx-auto w-full max-w-md" />
      </Reveal>
      <Reveal delay={0.15}>
        <p className="eyebrow">About Monia</p>
        <h2 className="display-lg mt-3">{about.heading}</h2>
        <div className="gold-rule mt-6" />
        <p className="lead mt-6">{about.intro}</p>
        <p className="mt-4 text-charcoal-soft">{about.body[0]}</p>
        <Link to="/about" className="btn-outline mt-8">Our philosophy</Link>
      </Reveal>
    </div>
  );
}

export function Testimonials() {
  return (
    <section className="section bg-blush-light">
      <div className="container-luxe">
        <SectionHeading eyebrow="Kind words" title="Client testimonials" />
        {testimonials.length ? (
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <Reveal key={t.name}>
                <figure className="card h-full bg-ivory">
                  <blockquote className="font-display text-xl italic leading-relaxed">“{t.quote}”</blockquote>
                  <figcaption className="mt-6 text-xs uppercase tracking-luxe text-champagne-dark">
                    {t.name}
                    {t.occasion ? ` · ${t.occasion}` : ''}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <div className="mx-auto max-w-xl text-center">
              <Bloom className="mx-auto mb-6 w-16 text-champagne" />
              <p className="font-display text-2xl italic text-charcoal-soft">Client stories will be shared here soon.</p>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-6">
                See recent work on Instagram
              </a>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function InstagramSection() {
  return (
    <section className="section">
      <div className="container-luxe">
        <SectionHeading eyebrow="Instagram" title={site.instagram.handle} text="Follow along for recent looks and behind-the-scenes moments." />
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
          {instagramTiles.map((t, i) => (
            <Reveal key={i} delay={i * 0.05}>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" aria-label="Open Instagram">
                <Photo src={t.src} alt={t.alt} ratio="1/1" tone={i + 1} />
              </a>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 text-center">
          <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-outline">
            Follow on Instagram
          </a>
        </div>
      </div>
    </section>
  );
}

export function BookingCta({ dark = true }: { dark?: boolean }) {
  return (
    <section className={`section text-center ${dark ? 'bg-charcoal' : 'bg-blush'}`}>
      <div className="container-luxe">
        <Reveal>
          <p className={`eyebrow ${dark ? '!text-champagne-light' : ''}`}>Reserve your date</p>
          <h2 className={`display-lg mx-auto mt-3 max-w-2xl ${dark ? '!text-ivory' : ''}`}>Let’s create your look</h2>
          <Link to="/booking" className="btn-gold mt-10">Book Appointment</Link>
        </Reveal>
      </div>
    </section>
  );
}
