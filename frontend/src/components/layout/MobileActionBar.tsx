import { Link, useLocation } from 'react-router-dom';
import { useContact } from '@/hooks/useContent';

/** Sticky Call / WhatsApp / Book bar for phones, where most enquiries start. */
export function MobileActionBar() {
  const { pathname } = useLocation();
  const { telLink, waLink } = useContact();
  if (pathname.startsWith('/admin')) return null;
  const item = 'flex flex-1 items-center justify-center py-4 text-[11px] font-medium uppercase tracking-luxe';
  return (
    <nav aria-label="Quick contact" className="fixed inset-x-0 bottom-0 z-50 flex border-t border-champagne/40 bg-ivory/95 backdrop-blur md:hidden">
      <a href={telLink} className={`${item} text-charcoal`}>Call</a>
      <a href={waLink()} target="_blank" rel="noopener noreferrer" className={`${item} border-x border-champagne/40 text-charcoal`}>WhatsApp</a>
      <Link to="/booking" className={`${item} bg-charcoal text-ivory`}>Book</Link>
    </nav>
  );
}
