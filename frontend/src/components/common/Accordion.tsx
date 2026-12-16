import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Faq } from '@/content/site';
import { ease } from '@/lib/motion';

export function Accordion({ items }: { items: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-champagne/30 border-y border-champagne/30">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={it.q}>
            <h3>
              <button
                type="button" aria-expanded={isOpen} aria-controls={`faq-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left font-display text-xl text-charcoal md:text-2xl"
              >
                {it.q}
                <span aria-hidden className={`text-2xl text-champagne-dark transition-transform duration-500 ease-luxe ${isOpen ? 'rotate-45' : ''}`}>+</span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-${i}`} role="region" key="c"
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.5, ease }} className="overflow-hidden"
                >
                  <p className="pb-6 pr-10 text-charcoal-soft">{it.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
