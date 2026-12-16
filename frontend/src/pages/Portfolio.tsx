import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { beforeAfter, portfolio, portfolioCategories } from '@/content/site';
import { usePageTitle } from '@/hooks/usePageTitle';
import { PageHero } from '@/components/common/PageHero';
import { Photo } from '@/components/common/Photo';
import { Lightbox } from '@/components/common/Lightbox';
import { BeforeAfter } from '@/components/common/BeforeAfter';
import { SectionHeading } from '@/components/common/SectionHeading';
import { BookingCta } from '@/components/common/Sections';

const ratios = ['4/5', '1/1', '3/4', '4/5', '5/4', '3/4'];

export default function Portfolio() {
  usePageTitle('Portfolio');
  const [cat, setCat] = useState<(typeof portfolioCategories)[number]>('All');
  const [idx, setIdx] = useState<number | null>(null);
  const items = cat === 'All' ? portfolio : portfolio.filter((p) => p.category === cat);

  return (
    <>
      <PageHero eyebrow="Portfolio" title="Selected work" text="Browse looks by category and tap any image to view it full screen." />
      <section className="section container-luxe">
        <div role="tablist" aria-label="Portfolio categories" className="mb-12 flex flex-wrap justify-center gap-2 md:gap-3">
          {portfolioCategories.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={`border px-5 py-2.5 text-xs font-medium uppercase tracking-luxe transition duration-500 ease-luxe ${cat === c ? 'border-charcoal bg-charcoal text-ivory' : 'border-champagne/40 hover:border-champagne-dark'}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="columns-2 gap-3 md:columns-3 md:gap-5 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {items.map((p, i) => (
              <motion.button
                key={p.id}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`View ${p.title} full screen`}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.5 }}
                className="mb-3 block w-full break-inside-avoid md:mb-5 lg:mb-6"
              >
                <Photo src={p.src} alt={p.alt} ratio={ratios[i % ratios.length]} tone={i} label={p.category} />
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
            <div className="grid gap-10 md:grid-cols-2">
              {beforeAfter.map((p) => (
                <BeforeAfter key={p.id} pair={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Lightbox items={items} index={idx} onClose={() => setIdx(null)} onChange={setIdx} />
      <BookingCta />
    </>
  );
}
