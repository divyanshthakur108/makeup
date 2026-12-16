import { motion } from 'framer-motion';
import { Bloom } from './Bloom';
import { ease } from '@/lib/motion';

export function PageHero({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <section className="relative overflow-hidden bg-blush-light">
      <Bloom className="pointer-events-none absolute -right-16 -top-16 w-72 text-champagne md:w-[26rem]" opacity={0.25} />
      <div className="container-luxe relative py-20 text-center md:py-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }}>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display-lg md:!text-7xl mt-4">{title}</h1>
          <div className="gold-rule mx-auto mt-6" />
          {text && <p className="lead mx-auto mt-6 max-w-2xl">{text}</p>}
        </motion.div>
      </div>
    </section>
  );
}
