import { Bloom } from './Bloom';

const tones = [
  'from-blush-light via-blush to-ivory-deep',
  'from-ivory-deep via-blush-light to-blush',
  'from-blush to-champagne-light/60',
  'from-ivory via-blush-light to-blush-deep/60',
];

/** Shows the real photo when `src` is provided; otherwise an elegant on-brand placeholder. */
export function Photo({
  src, alt, ratio = '4/5', tone = 0, label, className = '', zoom = true, priority = false,
}: {
  src?: string; alt: string; ratio?: string; tone?: number; label?: string; className?: string; zoom?: boolean; priority?: boolean;
}) {
  return (
    <div className={`group relative overflow-hidden bg-blush-light ${className}`} style={{ aspectRatio: ratio }}>
      {src ? (
        <img
          src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async"
          className={`h-full w-full object-cover transition duration-[1200ms] ease-luxe ${zoom ? 'group-hover:scale-[1.04]' : ''}`}
        />
      ) : (
        <div role="img" aria-label={alt} className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br ${tones[tone % tones.length]} text-champagne-dark`}>
          <Bloom className={`w-1/3 max-w-[120px] transition duration-[1200ms] ease-luxe ${zoom ? 'group-hover:scale-110' : ''}`} />
          {label && <span className="px-4 text-center text-[10px] font-medium uppercase tracking-luxe text-charcoal-soft/80">{label}</span>}
        </div>
      )}
    </div>
  );
}
