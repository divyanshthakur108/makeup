import { useState } from 'react';
import type { BeforeAfterPair } from '@/content/site';

/** Genuine paired photographs only. Drag the handle (or use the slider) to compare. */
export function BeforeAfter({ pair }: { pair: BeforeAfterPair }) {
  const [pos, setPos] = useState(50);
  return (
    <figure>
      <div className="relative mx-auto aspect-[4/5] max-w-md select-none overflow-hidden bg-blush-light">
        <img src={pair.after} alt={`${pair.alt} - after`} className="absolute inset-0 h-full w-full object-cover" />
        <img src={pair.before} alt={`${pair.alt} - before`} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
        <div className="pointer-events-none absolute inset-y-0 w-px bg-ivory shadow" style={{ left: `${pos}%` }} />
        <span className="absolute left-3 top-3 bg-charcoal/70 px-2 py-1 text-[10px] uppercase tracking-luxe text-ivory">Before</span>
        <span className="absolute right-3 top-3 bg-charcoal/70 px-2 py-1 text-[10px] uppercase tracking-luxe text-ivory">After</span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Compare before and after" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      </div>
      <figcaption className="mt-3 text-center text-sm text-charcoal-soft">{pair.title}</figcaption>
    </figure>
  );
}
