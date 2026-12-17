import { m as motion, useReducedMotion, type Variants } from 'framer-motion';
import { ease } from '@/lib/motion';

const tags = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p } as const;

/** Word-by-word masked rise. `accent` words are set in italic gold. */
export function SplitText({ children, as = 'h2', className = '', delay = 0, accent, onMount = false, stagger = 0.07 }: {
  children: string; as?: keyof typeof tags; className?: string; delay?: number; accent?: string[]; onMount?: boolean; stagger?: number;
}) {
  const reduce = useReducedMotion();
  const Tag = tags[as];
  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }
  const parent: Variants = { hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } };
  const word: Variants = { hidden: { y: '110%' }, show: { y: '0%', transition: { duration: 1, ease } } };
  const words = children.split(' ');
  const trigger = onMount ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, margin: '-60px' } };
  return (
    <Tag aria-label={children} className={className} variants={parent} initial="hidden" {...trigger}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.14em] align-bottom">
          <motion.span variants={word} className={`inline-block ${accent?.includes(w) ? 'gold-text italic' : ''}`}>{w}</motion.span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
