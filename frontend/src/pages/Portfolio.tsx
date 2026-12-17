import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import { beforeAfter } from '@/content/site';
import { useCategories, usePortfolio, useSite } from '@/hooks/useContent';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Photo } from '@/components/common/Photo';
import { Lightbox } from '@/components/common/Lightbox';
import { BeforeAfter } from '@/components/common/BeforeAfter';
import { SectionHeading } from '@/components/common/SectionHeading';
import { BookingCta } from '@/components/common/Sections';
import { ease } from '@/lib/motion';

export default function Portfolio() {
  usePageTitle('Portfolio');
  const site = useSite();
  const portfolio = usePortfolio();
  const portfolioCategories = ['All', ...useCategories()];
  const [cat, setCat] = useState('All');
  const [idx, setIdx] = useState<number | null>(null);
  const items = cat === 'All' ? portfolio : portfolio.filter((p) => p.category === cat);

  return (
    <>
      <PageHero eyebrow="Portfolio" title="Selected work" text="Browse looks by category and tap any image to view it full screen." />
      <section className="section container-luxe">
        {site.demoContent && (
          <p className="mx-auto mb-10 max-w-2xl border border-champagne/40 bg-blush-light px-5 py-3 text-center text-sm text-charcoal-soft">
            Demonstration content: these are licensed stock photographs, not Monia’s own work. <Link to="/credits" className="underline decoration-champagne underline-offset-4">Image credits</Link>
          </p>
        )}
        <div role="tablist" aria-label="Portfolio categories" className="no-scrollbar -mx-6 mb-10 flex snap-x gap-2 overflow-x-auto px-6 pb-2 md:mx-0 md:mb-12 md:flex-wrap md:justify-center md:gap-3 md:overflow-visible md:px-0">
          {portfolioCategories.map((c) => (
            <button
              key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
              className={`tap shrink-0 snap-start border px-5 py-3.5 text-xs font-medium uppercase tracking-luxe transition duration-500 ease-luxe ${cat === c ? 'border-charcoal bg-charcoal text-ivory' : 'border-champagne/40 hover:border-champagne-dark'}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="columns-2 gap-3 md:columns-3 md:gap-5 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {items.map((p, i) => (
              <motion.button
                key={p.id} type="button" onClick={() => setIdx(i)}
                initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.7, ease, delay: (i % 3) * 0.08 }}
                className="tap group relative mb-3 block w-full break-inside-avoid md:mb-5 lg:mb-6"
              >
                <span className="sr-only">View full screen: </span>
                <Photo slot={p.slot} src={p.src} alt={p.alt} label={p.category} tone={i} demo sizes="(min-width:1024px) 30vw, (min-width:768px) 33vw, 50vw" />
                <span className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-charcoal/60 via-transparent to-transparent p-4 opacity-0 transition duration-500 ease-luxe group-hover:opacity-100">
                  <span className="text-left text-xs uppercase tracking-luxe text-ivory">{p.category}<span className="mt-1 block font-display text-xl normal-case tracking-normal">{p.title}</span></span>
                </span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        {items.length === 0 && <p className="text-center text-charcoal-soft">No photographs in this category yet.</p>}
      </section>

      {beforeAfter.length > 0 && (
        <section className="section bg-blush-light">
          <div className="container-luxe">
            <SectionHeading eyebrow="Transformations" title="Before & after" text="Genuine photographs, shared with client permission." />
            <div className="grid gap-10 md:grid-cols-2">{beforeAfter.map((p) => (<BeforeAfter key={p.id} pair={p} />))}</div>
          </div>
        </section>
      )}

      <Lightbox items={items} index={idx} onClose={() => setIdx(null)} onChange={setIdx} />
      <BookingCta />
    </>
  );
}
