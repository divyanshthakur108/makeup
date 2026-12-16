import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { hero } from '@/content/site';
import { ease } from '@/lib/motion';
import { usePageTitle } from '@/hooks/usePageTitle';
import { Bloom } from '@/components/common/Bloom';
import { SectionHeading } from '@/components/common/SectionHeading';
import { AboutTeaser, BookingCta, InstagramSection, PortfolioPreview, ServicesGrid, Testimonials } from '@/components/common/Sections';

export default function Home() {
  usePageTitle();
  return (
    <>
      <section className="relative isolate flex min-h-[calc(100svh-5rem)] items-center overflow-hidden">
        {hero.image ? (
          <>
            <img src={hero.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ivory/90 via-ivory/50 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-blush-light via-ivory to-blush">
            <Bloom className="absolute -right-32 top-1/2 w-[30rem] -translate-y-1/2 text-champagne opacity-40 md:-right-40 md:w-[40rem] lg:right-[6%] lg:w-[44rem] lg:opacity-100" opacity={0.3} />
          </div>
        )}
        <div className="container-luxe py-20">
          <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease }} className="max-w-2xl">
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1 className="display-xl mt-5">
              {hero.headline.replace('.', '')}
              <span className="gold-text italic">.</span>
            </h1>
            <p className="lead mt-6 max-w-lg">{hero.subheadline}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/booking" className="btn-primary">Book Appointment</Link>
              <Link to="/portfolio" className="btn-outline">View Portfolio</Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="section container-luxe">
        <SectionHeading eyebrow="Services" title="Featured makeup services" text="Thoughtfully tailored looks for the moments that matter most." />
        <ServicesGrid />
        <div className="mt-14 text-center"><Link to="/services" className="btn-ghost">All services</Link></div>
      </section>

      <section className="section bg-ivory-deep">
        <div className="container-luxe">
          <SectionHeading eyebrow="Portfolio" title="A glimpse of the work" />
          <PortfolioPreview />
          <div className="mt-14 text-center"><Link to="/portfolio" className="btn-outline">Explore portfolio</Link></div>
        </div>
      </section>

      <section className="section container-luxe"><AboutTeaser /></section>
      <Testimonials />
      <InstagramSection />
      <BookingCta />
    </>
  );
}
