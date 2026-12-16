import { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { PortfolioItem } from '@/content/site';
import { Photo } from './Photo';

export function Lightbox({ items, index, onClose, onChange }: {
  items: PortfolioItem[]; index: number | null; onClose: () => void; onChange: (i: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index !== null;
  const go = useCallback((d: number) => { if (index !== null) onChange((index + d + items.length) % items.length); }, [index, items.length, onChange]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, go, onClose]);

  const item = index !== null ? items[index] : null;
  return (
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog" aria-modal="true" aria-label={`${item.title} - full screen view`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal/95 p-4 md:p-10"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
          onClick={onClose}
        >
          <button ref={closeRef} onClick={onClose} aria-label="Close" className="absolute right-5 top-5 h-11 w-11 text-3xl text-ivory hover:text-champagne-light">×</button>
          {items.length > 1 && (<>
            <button onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous image" className="absolute left-2 top-1/2 h-12 w-12 -translate-y-1/2 text-4xl text-ivory hover:text-champagne-light md:left-6">‹</button>
            <button onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next image" className="absolute right-2 top-1/2 h-12 w-12 -translate-y-1/2 text-4xl text-ivory hover:text-champagne-light md:right-6">›</button>
          </>)}
          <motion.figure key={item.id} initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md text-center" onClick={(e) => e.stopPropagation()}>
            <Photo src={item.src} alt={item.alt} ratio="4/5" label={item.category} zoom={false} className="max-h-[75vh] w-full" />
            <figcaption className="mt-4 text-sm tracking-wide text-ivory/80">{item.title} · {index! + 1} / {items.length}</figcaption>
          </motion.figure>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
