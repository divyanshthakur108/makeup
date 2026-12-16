import { Link, NavLink, Outlet } from 'react-router-dom';
import { config } from '@/config/env';

const nav = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/contact', label: 'Contact' },
];

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-champagne/30 bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-2xl tracking-wide text-plum">Monia</Link>
          <nav className="flex gap-6 text-xs uppercase tracking-widest">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end className={({ isActive }) => (isActive ? 'text-champagne' : 'hover:text-champagne')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-espresso py-8 text-center text-sm text-ivory/70">
        © {new Date().getFullYear()} Monia Makeup Artist · {config.phoneDisplay}
      </footer>
    </div>
  );
}
