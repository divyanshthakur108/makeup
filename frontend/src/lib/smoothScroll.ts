import { useEffect } from 'react';
import type Lenis from 'lenis';

let lenis: Lenis | null = null;
export const stopScroll = () => lenis?.stop();
export const startScroll = () => lenis?.start();
export const scrollToTop = () => (lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0));

/**
 * Gentle inertial scrolling for mouse/trackpad users only. Touch devices and reduced-motion users keep the
 * browser's native scrolling (better momentum, no JS on the scroll path). The library is loaded on demand,
 * after first paint, so it never competes with the hero image for the main thread.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const mq = (q: string) => window.matchMedia(q).matches;
    if (mq('(prefers-reduced-motion: reduce)') || mq('(pointer: coarse)') || mq('(hover: none)')) return;
    let cancelled = false;
    let raf = 0;
    let instance: Lenis | null = null;
    const start = () => {
      import('lenis').then(({ default: LenisCtor }) => {
        if (cancelled) return;
        instance = new LenisCtor({ duration: 1.05, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
        lenis = instance;
        const loop = (time: number) => { instance?.raf(time); raf = requestAnimationFrame(loop); };
        raf = requestAnimationFrame(loop);
      });
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
    const handle = idle(start);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (window.cancelIdleCallback && typeof handle === 'number') window.cancelIdleCallback(handle);
      instance?.destroy();
      lenis = null;
    };
  }, []);
}
