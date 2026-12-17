import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import { nav } from '@/content/site';
import { useContact } from '@/hooks/useContent';
import { startScroll, stopScroll } from '@/lib/smoothScroll';

export function Logo({ className = '', light = false }: { className?: string; light?: boolean }) {
  const { site } = useContact();
  return (
    <Link to="/" className={`inline-flex flex-col leading-none ${className}`}>
      <span className={`font-display text-[2rem] italic ${light ? 'text-ivory' : 'text-charcoal'}`}>{site.shortName}</span>
      <span className={`mt-0.5 text-[8px] font-medium uppercase tracking-[0.42em] ${light ? 'text-champagne-light' : 'text-champagne-dark'}`}>Makeup Artist</span>
      <span className="sr-only">, home</span>
    </Link>
  );
}

export function Header() {
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const { site, telLink } = useContact();
  const open = openAt === pathname; // the menu is tied to the page it was opened on, so navigating closes it
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpenAt(null); burgerRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) stopScroll();
    return () => {
      document.body.style.overflow = '';
      startScroll();
    };
  }, [open]);

  return (
    <>
    <header className={`sticky top-0 z-40 transition duration-500 ease-luxe ${scrolled || open ? 'border-b border-champagne/30 bg-ivory/95 shadow-soft backdrop-blur' : 'border-b border-transparent bg-ivory/80 backdrop-blur-sm'}`}>
      <div className="container-luxe flex h-20 items-center justify-between">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end className={({ isActive }) => `relative py-2 text-xs font-medium uppercase tracking-luxe transition-colors duration-300 after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-champagne after:transition-all after:duration-500 ${isActive ? 'text-champagne-dark after:w-full' : 'text-charcoal after:w-0 hover:text-champagne-dark hover:after:w-full'}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-6 whitespace-nowrap lg:flex">
          <a href={telLink} className="hidden text-sm tracking-wide xl:inline text-charcoal-soft hover:text-champagne-dark">{site.phone.display}</a>
          <Link to="/booking" className="btn-primary !px-6 !py-3">Book Appointment</Link>
        </div>
        <button ref={burgerRef} className="flex h-11 w-11 flex-col items-center justify-center gap-[6px] lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className={`h-px w-6 bg-charcoal transition duration-500 ease-luxe ${open ? 'translate-y-[7px] rotate-45' : ''}`} />
          <span className={`h-px w-6 bg-charcoal transition duration-300 ${open ? 'opacity-0' : ''}`} />
          <span className={`h-px w-6 bg-charcoal transition duration-500 ease-luxe ${open ? '-translate-y-[7px] -rotate-45' : ''}`} />
        </button>
      </div>
    </header>

      <AnimatePresence>
        {open && (
          <motion.div id="mobile-menu" data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
            className="fixed inset-x-0 bottom-0 top-20 z-30 overflow-y-auto bg-ivory lg:hidden">
            <nav aria-label="Mobile" className="container-luxe flex min-h-full flex-col justify-center gap-1 py-10">
              {nav.map((n, i) => (
                <motion.div key={n.to} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i + 0.1, duration: 0.5 }}>
                  <NavLink to={n.to} end className={({ isActive }) => `block border-b border-champagne/25 py-4 font-display text-3xl ${isActive ? 'text-champagne-dark' : 'text-charcoal'}`}>{n.label}</NavLink>
                </motion.div>
              ))}
              <div className="mt-8 flex flex-col gap-4">
                <Link to="/booking" className="btn-primary">Book Appointment</Link>
                <a href={telLink} className="btn-outline">Call {site.phone.display}</a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
