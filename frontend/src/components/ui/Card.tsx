import type { HTMLAttributes } from 'react';

type Tone = 'default' | 'blush' | 'dark';
const tones: Record<Tone, string> = { default: 'card', blush: 'card-blush', dark: 'card-dark' };

export function Card({ tone = 'default', className = '', ...props }: HTMLAttributes<HTMLDivElement> & { tone?: Tone }) {
  return <div className={`${tones[tone]} ${className}`} {...props} />;
}
