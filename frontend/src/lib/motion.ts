import type { Transition, Variants } from 'framer-motion';

/** Monia motion language: slow, soft, confident. Never bouncy. */
export const ease = [0.22, 1, 0.36, 1] as const;
export const duration = { fast: 0.3, base: 0.6, slow: 0.9 } as const;
export const transition: Transition = { duration: duration.base, ease };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: duration.slow, ease } },
};
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: duration.slow, ease } },
};
export const stagger = (gap = 0.12): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap } },
});
