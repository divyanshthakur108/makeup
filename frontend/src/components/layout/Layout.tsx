import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { Header } from './Header';
import { Footer } from './Footer';
import { WhatsAppButton } from './WhatsAppButton';
import { MobileActionBar } from './MobileActionBar';
import { scrollToTop, useSmoothScroll } from '@/lib/smoothScroll';
import { ease } from '@/lib/motion';

/** Thin gold line that sweeps across the top on every route change. */
function RouteProgress({ id }: { id: string }) {
  return (
    <motion.div
      key={id} aria-hidden initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: 1, opacity: [1, 1, 0] }}
      transition={{ duration: 0.9, ease, opacity: { duration: 1.1, times: [0, 0.7, 1] } }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2px] origin-left bg-gradient-to-r from-champagne-light via-champagne to-champagne-dark"
    />
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin'); // staff area: no marketing call/WhatsApp bars covering the tools
  useSmoothScroll();
  useEffect(() => {
    scrollToTop();
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-ivory focus:p-3">Skip to content</a>
      <RouteProgress id={pathname} />
      <Header />
      <motion.main id="main" key={pathname} className="flex-1" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
        <Outlet />
      </motion.main>
      <div className={isAdmin ? '' : 'pb-14 md:pb-0'}><Footer /></div>
      {!isAdmin && <WhatsAppButton />}
      {!isAdmin && <MobileActionBar />}
    </div>
  );
}
