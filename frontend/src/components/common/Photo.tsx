import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { m as motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import manifestJson from '@/content/imageManifest.json';
import { useSiteImages } from '@/hooks/useSiteImages';
import { ease } from '@/lib/motion';
import { Bloom } from './Bloom';

export interface ManifestEntry {
  width: number; height: number; widths: number[]; blur: string; color: string; alt: string; category: string;
  credit: { photographer: string; url: string; source: string; license: string };
}
export const manifest = manifestJson as Record<string, ManifestEntry>;
export const hasImage = (slot?: string): slot is string => !!slot && slot in manifest;

const tones = ['from-blush-light via-blush to-ivory-deep', 'from-ivory-deep via-blush-light to-blush', 'from-blush to-champagne-light/60', 'from-ivory via-blush-light to-blush-deep/60'];

interface Props {
  slot?: string; // key in the image manifest (also the key used by the admin dashboard)
  src?: string; // raw URL fallback (e.g. a custom photo placed in /public)
  alt?: string;
  ratio?: string; // CSS aspect ratio, e.g. '4/5'. Defaults to the photo's own ratio
  sizes?: string;
  priority?: boolean;
  reveal?: 'curtain' | 'fade' | 'none';
  parallax?: number; // percent of travel, e.g. 6
  zoom?: boolean;
  position?: string; // object-position
  label?: string; // shown on placeholders
  tone?: number;
  demo?: boolean; // show the small "Demo photo" tag
  className?: string;
}

/** Responsive AVIF/WebP picture with blur-up, no layout shift, a curtain reveal and optional parallax. */
/** Scroll-linked parallax layer. The scroll listener only exists for photos that ask for it (most don't). */
function ParallaxLayer({ target, parallax, children }: { target: RefObject<HTMLElement | null>; parallax: number; children: ReactNode }) {
  const { scrollYProgress } = useScroll({ target, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`]);
  return <motion.div className="absolute inset-0" style={{ y, scale: 1 + (parallax * 2.4) / 100 }}>{children}</motion.div>;
}
function Layer({ target, parallax, children }: { target: RefObject<HTMLElement | null>; parallax: number; children: ReactNode }) {
  return parallax ? <ParallaxLayer target={target} parallax={parallax}>{children}</ParallaxLayer> : <div className="absolute inset-0">{children}</div>;
}

export function Photo({
  slot, src, alt, ratio, sizes = '(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw', priority = false,
  reveal = 'curtain', parallax = 0, zoom = true, position = 'center', label, tone = 0, demo = false, className = '',
}: Props) {
  const reduce = useReducedMotion();
  const entry = hasImage(slot) ? manifest[slot] : undefined;
  const override = useSiteImages().data?.[slot ?? ''];
  const aspect = ratio ?? (entry ? `${entry.width}/${entry.height}` : '4/5');
  const text = alt ?? override?.alt ?? entry?.alt ?? label ?? '';
  const url = src ?? override?.url;
  const ref = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { if (imgRef.current?.complete && imgRef.current.naturalWidth) setLoaded(true); }, []);

  const animate = !reduce && reveal !== 'none';
  const hasPhoto = !!(entry || url);
  const inner = hasPhoto ? (
    <Layer target={ref} parallax={reduce ? 0 : parallax}>
      <motion.div
        className="h-full w-full"
        initial={animate && reveal === 'curtain' ? { scale: 1.18 } : false}
        whileInView={animate && reveal === 'curtain' && !priority ? { scale: 1 } : undefined}
        animate={animate && reveal === 'curtain' && priority ? { scale: 1 } : undefined}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 1.5, ease }}
      >
        {url ? (
          <img ref={imgRef} src={url} alt={text} loading={priority ? 'eager' : 'lazy'} decoding="async" onLoad={() => setLoaded(true)}
            className={`h-full w-full object-cover transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${zoom ? 'transition-transform duration-[1400ms] ease-luxe group-hover:scale-[1.05]' : ''}`} style={{ objectPosition: position }} />
        ) : (
          <picture>
            <source type="image/avif" sizes={sizes} srcSet={entry!.widths.map((w) => `/images/${slot}-${w}.avif ${w}w`).join(', ')} />
            <source type="image/webp" sizes={sizes} srcSet={entry!.widths.map((w) => `/images/${slot}-${w}.webp ${w}w`).join(', ')} />
            <img
              ref={imgRef} src={`/images/${slot}-${entry!.widths.includes(960) ? 960 : entry!.widths.at(-1)}.webp`} alt={text}
              width={entry!.width} height={entry!.height} sizes={sizes}
              loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'} onLoad={() => setLoaded(true)}
              className={`h-full w-full object-cover transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${zoom ? 'transition-transform duration-[1400ms] ease-luxe group-hover:scale-[1.05]' : ''}`}
              style={{ objectPosition: position }}
            />
          </picture>
        )}
      </motion.div>
    </Layer>
  ) : (
    <div role="img" aria-label={text} className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br ${tones[tone % tones.length]} text-champagne-dark`}>
      <Bloom className="w-1/3 max-w-[120px]" />
      {label && <span className="px-4 text-center text-[10px] font-medium uppercase tracking-luxe text-charcoal-soft/80">{label}</span>}
    </div>
  );

  return (
    <motion.div
      ref={ref}
      className={`group relative overflow-hidden bg-blush-light ${className}`}
      style={{ aspectRatio: aspect, backgroundColor: entry?.color, backgroundImage: entry ? `url(${entry.blur})` : undefined, backgroundSize: 'cover' }}
      initial={animate && reveal === 'curtain' && !priority ? { clipPath: 'inset(0 0 99% 0)' } : animate && (reveal === 'fade' || priority) ? { opacity: 0 } : false}
      whileInView={animate && !priority ? (reveal === 'curtain' ? { clipPath: 'inset(0 0 0% 0)' } : { opacity: 1 }) : undefined}
      animate={animate && priority ? { opacity: 1 } : undefined}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: priority ? 0.6 : 1.2, ease }}
    >
      {inner}
      {demo && entry && (
        <span className="pointer-events-none absolute bottom-2 left-2 bg-charcoal/60 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-ivory backdrop-blur-sm">Demo photo</span>
      )}
    </motion.div>
  );
}
