import { Link } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { hero } from '@/content/site';
import { useSite } from '@/hooks/useContent';
import { ease } from '@/lib/motion';
import { usePageTitle } from '@/hooks/usePageTitle';
import { Photo } from '@/components/common/Photo';
import { SplitText } from '@/components/common/SplitText';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Reveal } from '@/components/common/Reveal';
import {
  AboutTeaser, BookingCta, ExperienceBand, InstagramSection, Marquee, PortfolioPreview, ServicesGrid, Testimonials,
} from '@/components/common/Sections';

export default function Home() {
  usePageTitle();
  const site = useSite();
  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-blush-light via-ivory to-ivory">
        <div className="container-luxe grid min-h-[calc(100svh-5rem)] items-center gap-5 py-6 sm:gap-8 sm:py-10 lg:grid-cols-12 lg:gap-6 lg:py-14">
          <div className="order-2 text-center lg:order-1 lg:col-span-6 lg:text-left">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, ease }} className="eyebrow">{site.hero.eyebrow}</motion.p>
            <SplitText as="h1" onMount delay={0.15} accent={['composed.']} className="display-xl mt-4 sm:mt-5">{site.hero.headline}</SplitText>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.7, ease }} className="lead mx-auto mt-4 max-w-lg sm:mt-6 lg:mx-0">
              {site.hero.subheadline}
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.9, ease }} className="mt-6 flex flex-wrap justify-center gap-3 sm:mt-9 sm:gap-4 lg:justify-start">
              <Link to="/booking" className="btn-primary">Book Appointment</Link>
              <Link to="/portfolio" className="btn-outline">View Portfolio</Link>
            </motion.div>
            {site.demoContent && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 1 }} className="mt-8 text-[11px] uppercase tracking-[0.2em] text-charcoal-muted">
                Demonstration photography · <Link to="/credits" className="underline decoration-champagne underline-offset-4">image credits</Link>
              </motion.p>
            )}
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="relative mx-auto w-[min(78%,calc(30svh*0.8))] sm:w-[min(88%,calc(50svh*0.8))] lg:w-[min(100%,calc(72svh*0.8))]">
              <Photo slot={hero.image} alt="Bride in red with floral hair detail" priority parallax={3} className="arch shadow-soft" sizes="(min-width:1024px) 520px, 90vw" position="50% 25%" />
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, delay: 0.6, ease }} className="pointer-events-none absolute -right-3 -top-3 -z-10 h-full w-full arch border border-champagne/60 lg:-right-6 lg:-top-5" />
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 1, ease }} className="absolute -bottom-4 -left-3 hidden w-28 sm:block lg:-left-12 lg:w-36">
                <Photo slot="bridal-detail" ratio="1/1" priority reveal="none" zoom={false} className="rounded-full border-4 border-ivory shadow-soft" sizes="150px" />
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <Marquee />

      <section className="section container-luxe defer-paint">
        <SectionHeading eyebrow="Services" title="Featured makeup services" text="Thoughtfully tailored looks for the moments that matter most." />
        <ServicesGrid />
        <Reveal><div className="mt-16 text-center"><Link to="/services" className="btn-ghost">All services</Link></div></Reveal>
      </section>

      <section className="section bg-ivory-deep defer-paint">
        <div className="container-luxe">
          <SectionHeading eyebrow="Portfolio" title="A glimpse of the work" text={site.demoContent ? 'Showing licensed stock photography as demonstration content.' : undefined} />
          <PortfolioPreview />
          <Reveal><div className="mt-16 text-center"><Link to="/portfolio" className="btn-outline">Explore portfolio</Link></div></Reveal>
        </div>
      </section>

      <ExperienceBand />
      <section className="section container-luxe defer-paint"><AboutTeaser /></section>
      <Testimonials />
      <InstagramSection />
      <BookingCta />
    </>
  );
}
