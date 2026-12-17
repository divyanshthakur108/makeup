import { useCallback, useEffect, useRef } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { AnimatePresence, LazyMotion, m as motion, type PanInfo } from 'framer-motion';
import type { PortfolioItem } from '@/content/site';
import { useSite } from '@/hooks/useContent';
import { startScroll, stopScroll } from '@/lib/smoothScroll';
import { ease } from '@/lib/motion';
import { Photo, hasImage, manifest } from './Photo';

const loadDragFeatures = () => import('@/lib/motionFeatures').then((r) => r.default);

export function Lightbox({ items, index, onClose, onChange }: {
  items: PortfolioItem[]; index: number | null; onClose: () => void; onChange: (i: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const site = useSite();
  const open = index !== null;
  const go = useCallback((d: number) => { if (index !== null) onChange((index + d + items.length) % items.length); }, [index, items.length, onChange]);

  useFocusTrap(open, dialogRef);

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
    stopScroll();
    closeRef.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; startScroll(); };
  }, [open, go, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -500) go(1);
    else if (info.offset.x > 70 || info.velocity.x > 500) go(-1);
  };

  const item = index !== null ? items[index] : null;
  const credit = item?.slot && hasImage(item.slot) ? manifest[item.slot]!.credit : null;
  // drag (swipe) lives in the larger feature set; it loads with the gallery only
  return (
    <LazyMotion features={loadDragFeatures}>
    <AnimatePresence>
      {item && (
        <motion.div
          ref={dialogRef} role="dialog" aria-modal="true" aria-label={`${item.title} - full screen view`} data-lenis-prevent
          className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal/95 p-3 backdrop-blur-sm md:p-10"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} onClick={onClose}
        >
          <button ref={closeRef} onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 h-12 w-12 text-4xl text-ivory hover:text-champagne-light md:right-6 md:top-5">×</button>
          {items.length > 1 && (<>
            <button onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous image" className="absolute left-1 top-1/2 z-10 h-12 w-12 -translate-y-1/2 text-4xl text-ivory hover:text-champagne-light md:left-6">‹</button>
            <button onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next image" className="absolute right-1 top-1/2 z-10 h-12 w-12 -translate-y-1/2 text-4xl text-ivory hover:text-champagne-light md:right-6">›</button>
          </>)}
          <motion.figure
            key={item.id} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} onDragEnd={onDragEnd}
            initial={{ opacity: 0, scale: 0.96, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.6, ease }}
            className="flex max-h-full w-full max-w-lg cursor-grab flex-col items-center text-center active:cursor-grabbing" onClick={(e) => e.stopPropagation()}
          >
            <div className="max-h-[78vh] w-auto" style={{ aspectRatio: item.slot && hasImage(item.slot) ? `${manifest[item.slot]!.width}/${manifest[item.slot]!.height}` : '4/5', height: '78vh', maxWidth: '100%' }}>
              <Photo slot={item.slot} src={item.src} alt={item.alt} label={item.category} reveal="fade" zoom={false} priority sizes="(min-width:768px) 600px, 100vw" className="!h-full !w-full !aspect-auto" />
            </div>
            <figcaption className="mt-4 text-sm tracking-wide text-ivory/80">
              {item.title} · {index! + 1} / {items.length}
              {site.demoContent && credit && (
                <span className="mt-1 block text-xs text-ivory/55">
                  Demonstration image, not Monia’s work · Photo by {credit.photographer} on <a className="underline" href={credit.url} target="_blank" rel="noopener noreferrer">Unsplash</a>
                </span>
              )}
            </figcaption>
          </motion.figure>
        </motion.div>
      )}
    </AnimatePresence>
    </LazyMotion>
  );
}
