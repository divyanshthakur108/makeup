import { Link } from 'react-router-dom';
import { nav } from '@/content/site';
import { useServices, useContact } from '@/hooks/useContent';
import { Logo } from './Header';

export function Footer() {
  const { site, telLink, waLink } = useContact();
  const services = useServices();
  return (
    <footer className="bg-charcoal text-ivory/75">
      <div className="container-luxe grid gap-12 py-16 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">{site.description}</p>
        </div>
        <div>
          <h2 className="eyebrow !text-champagne-light">Explore</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {nav.map((n) => <li key={n.to}><Link className="hover:text-champagne-light" to={n.to}>{n.label}</Link></li>)}
            <li><Link className="hover:text-champagne-light" to="/booking">Book Appointment</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow !text-champagne-light">Services</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {services.map((s) => <li key={s.slug}><Link className="hover:text-champagne-light" to={`/booking?service=${s.slug}`}>{s.title}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="eyebrow !text-champagne-light">Get in touch</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><a className="hover:text-champagne-light" href={telLink}>{site.phone.display}</a></li>
            <li><a className="hover:text-champagne-light" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li><a className="hover:text-champagne-light" href={site.instagram.url} target="_blank" rel="noopener noreferrer">Instagram {site.instagram.handle}</a></li>
            {site.email && <li><a className="hover:text-champagne-light" href={`mailto:${site.email}`}>{site.email}</a></li>}
            {site.address && <li>{site.address}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-luxe flex flex-col items-center justify-between gap-3 py-6 text-xs md:flex-row">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <div className="flex gap-2"><Link to="/credits" className="inline-block px-2 py-3 hover:text-champagne-light">Image credits</Link><Link to="/privacy" className="inline-block px-2 py-3 hover:text-champagne-light">Privacy Policy</Link></div>
        </div>
      </div>
    </footer>
  );
}
