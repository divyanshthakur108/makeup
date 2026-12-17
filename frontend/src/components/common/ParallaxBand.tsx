import { useRef, type ReactNode } from 'react';
import { m as motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Photo, hasImage, manifest } from './Photo';

/** Full-width image band with a slow background parallax and a readable overlay. */
export function ParallaxBand({ slot, children, className = '', overlay = 'from-charcoal/80 via-charcoal/55 to-charcoal/80' }: { slot: string; children: ReactNode; className?: string; overlay?: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-12%', '12%']);
  return (
    <section ref={ref} className={`relative isolate overflow-hidden ${className}`} style={{ backgroundColor: hasImage(slot) ? manifest[slot]!.color : undefined }}>
      <motion.div className="absolute -inset-y-[14%] inset-x-0 -z-20" style={reduce ? undefined : { y }}>
        <Photo slot={slot} ratio="16/9" reveal="none" zoom={false} sizes="100vw" className="!h-full !w-full !aspect-auto" />
      </motion.div>
      <div className={`absolute inset-0 -z-10 bg-gradient-to-b ${overlay}`} />
      {children}
    </section>
  );
}
