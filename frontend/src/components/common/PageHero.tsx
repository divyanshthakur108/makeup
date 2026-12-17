import { m as motion } from 'framer-motion';
import { Bloom } from './Bloom';
import { Photo } from './Photo';
import { SplitText } from './SplitText';
import { ease } from '@/lib/motion';

export function PageHero({ eyebrow, title, text, image }: { eyebrow: string; title: string; text?: string; image?: string }) {
  const dark = !!image;
  return (
    <section className={`relative isolate overflow-hidden ${dark ? 'bg-charcoal' : 'bg-blush-light'}`}>
      {dark ? (
        <>
          <div className="absolute inset-0 -z-20"><Photo slot={image} ratio="16/9" reveal="none" zoom={false} sizes="100vw" parallax={5} className="!h-full !w-full !aspect-auto" /></div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-charcoal/75 via-charcoal/60 to-charcoal/80" />
        </>
      ) : (
        <Bloom className="pointer-events-none absolute -right-16 -top-16 w-72 text-champagne md:w-[26rem]" opacity={0.25} />
      )}
      <div className="container-luxe relative py-24 text-center md:py-32">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, ease }} className={`eyebrow ${dark ? '!text-champagne-light' : ''}`}>{eyebrow}</motion.p>
        <SplitText as="h1" onMount className={`display-lg mt-4 md:!text-7xl ${dark ? '!text-ivory' : ''}`}>{title}</SplitText>
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, delay: 0.5, ease }} className="gold-rule mx-auto mt-6 origin-center" />
        {text && <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.55, ease }} className={`lead mx-auto mt-6 max-w-2xl ${dark ? '!text-ivory/80' : ''}`}>{text}</motion.p>}
      </div>
    </section>
  );
}
