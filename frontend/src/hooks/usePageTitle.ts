import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '@/hooks/useContent';

/** Page-specific descriptions (generic on purpose: no claims about experience, prices or awards). */
const DESCRIPTIONS: Record<string, string> = {
  About: 'Meet Monia, a makeup artist for brides and special occasions.',
  Services: 'Bridal, engagement, party, reception, HD and airbrush makeup and hairstyling. Send a request for a personal quote.',
  Portfolio: 'A selection of bridal and occasion makeup looks.',
  'Book Appointment': 'Request a makeup appointment. Choose your service, date and time, and Monia confirms availability personally.',
  Contact: 'Call, WhatsApp, email or send a message to enquire about makeup services.',
  FAQ: 'Answers to common questions about booking, pricing and preparing for your makeup appointment.',
  'Privacy Policy': 'How your details are used when you enquire or request an appointment.',
  'Image credits': 'Credits for the demonstration photography used on this website.',
};

function setTag(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) { el = create(); document.head.appendChild(el); }
  el.setAttribute(attr, value);
}
const meta = (key: 'name' | 'property', name: string, content: string) =>
  setTag(`meta[${key}="${name}"]`, () => { const m = document.createElement('meta'); m.setAttribute(key, name); return m; }, 'content', content);

/** Sets the document title and the SEO/social tags for the current page. */
export function usePageTitle(title?: string, opts: { noindex?: boolean } = {}) {
  const site = useSite();
  const { pathname } = useLocation();
  const noindex = !!opts.noindex;

  useEffect(() => {
    const full = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
    const description = (title && DESCRIPTIONS[title]) || site.description;
    const origin = window.location.origin;
    const url = origin + pathname;
    document.title = full;
    meta('name', 'description', description);
    meta('property', 'og:title', full);
    meta('property', 'og:description', description);
    meta('property', 'og:type', 'website');
    meta('property', 'og:site_name', site.name);
    meta('property', 'og:url', url);
    meta('property', 'og:image', origin + '/og-cover.jpg');
    meta('name', 'twitter:card', 'summary_large_image');
    setTag('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l; }, 'href', url);
    meta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    const ld = {
      '@context': 'https://schema.org', '@type': 'HealthAndBeautyBusiness', name: site.name, description: site.description, url: origin,
      image: origin + '/og-cover.jpg', telephone: site.phone.display, email: site.email || undefined,
      sameAs: site.instagram.url ? [site.instagram.url] : undefined,
    };
    setTag('script[type="application/ld+json"]', () => { const s = document.createElement('script'); s.type = 'application/ld+json'; return s; }, 'data-managed', 'true');
    document.head.querySelector('script[type="application/ld+json"]')!.textContent = JSON.stringify(ld);
  }, [title, site.name, site.tagline, site.description, site.email, site.phone.display, site.instagram.url, pathname, noindex]);
}
