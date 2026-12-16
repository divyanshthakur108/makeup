import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { about as staticAbout, portfolio as staticPortfolio, services as staticServices, site as staticSite, hero as staticHero, testimonials as staticTestimonials } from '@/content/site';
import type { PortfolioItem, Service, Testimonial } from '@/content/site';

const STALE = 60_000;

// ---------- API shapes ----------
interface ApiMedia { url: string; alt?: string; width?: number; height?: number }
interface ApiService { _id: string; slug: string; title: string; short: string; description: string; startingPrice: string; featured: boolean; imageSlot: string; media: ApiMedia | null }
interface ApiCategory { _id: string; name: string; slug: string }
interface ApiPortfolio { _id: string; title: string; alt: string; category: ApiCategory | null; imageSlot: string; media: ApiMedia | null; featured: boolean }
interface ApiTestimonial { _id: string; name: string; occasion: string; quote: string; rating?: number }
interface ApiSettings {
  businessName: string; tagline: string; description: string; phoneDisplay: string; phoneTel: string; whatsappNumber: string; whatsappMessage: string;
  email: string; address: string; hours: string; instagramHandle: string; instagramUrl: string; heroHeadline: string; heroSubheadline: string; demoContent: boolean;
  heroEyebrow: string; bandHeading: string; aboutHeading: string; aboutIntro: string; aboutBody: string; ctaHeading: string; pricingNote: string;
}

// ---------- Settings ----------
export type SiteSettings = typeof staticSite & {
  hero: { eyebrow: string; headline: string; subheadline: string };
  about: { heading: string; intro: string; body: string[] };
  home: { bandHeading: string; ctaHeading: string };
  pricingNote: string;
};

const fallbackSite: SiteSettings = {
  ...staticSite,
  hero: { eyebrow: staticHero.eyebrow, headline: staticHero.headline, subheadline: staticHero.subheadline },
  about: { heading: staticAbout.heading, intro: staticAbout.intro, body: staticAbout.body },
  home: { bandHeading: 'Makeup that looks like you, only more luminous.', ctaHeading: 'Let’s create your look' },
  pricingNote: 'Every look is tailored to you. Pricing is personal, so share your plans and receive a quote.',
};

const mapSettings = (s: ApiSettings): SiteSettings => ({
  ...staticSite,
  name: s.businessName,
  tagline: s.tagline,
  description: s.description,
  phone: { display: s.phoneDisplay, tel: s.phoneTel, whatsapp: s.whatsappNumber },
  whatsappMessage: s.whatsappMessage,
  email: s.email,
  address: s.address,
  hours: s.hours,
  instagram: { handle: s.instagramHandle, url: s.instagramUrl },
  demoContent: s.demoContent,
  hero: { eyebrow: s.heroEyebrow, headline: s.heroHeadline, subheadline: s.heroSubheadline },
  about: { heading: s.aboutHeading, intro: s.aboutIntro, body: s.aboutBody.split(/\n+/).filter(Boolean) },
  home: { bandHeading: s.bandHeading, ctaHeading: s.ctaHeading },
  pricingNote: s.pricingNote,
});

/** Website settings from the API; the bundled defaults are only used until the API answers (or if it is unreachable). */
export function useSite(): SiteSettings {
  const q = useQuery({ queryKey: ['settings'], queryFn: () => api<ApiSettings>('/settings'), staleTime: STALE, retry: 1 });
  return q.data ? mapSettings(q.data) : fallbackSite;
}

export function useContact() {
  const site = useSite();
  return {
    site,
    telLink: `tel:${site.phone.tel}`,
    waLink: (text: string = site.whatsappMessage) => `https://wa.me/${site.phone.whatsapp}?text=${encodeURIComponent(text)}`,
  };
}

// ---------- Services ----------
const mapService = (s: ApiService): Service & { imageUrl?: string } => ({
  slug: s.slug, title: s.title, short: s.short, description: s.description, featured: s.featured,
  startingPrice: s.startingPrice, image: s.imageSlot || undefined, imageUrl: s.media?.url,
});

export function useServices(): (Service & { imageUrl?: string })[] {
  const q = useQuery({ queryKey: ['services'], queryFn: () => api<ApiService[]>('/services'), staleTime: STALE, retry: 1 });
  return q.data ? q.data.map(mapService) : staticServices;
}

// ---------- Portfolio ----------
export type GalleryItem = Omit<PortfolioItem, 'category'> & { category: string; featured?: boolean };

const mapPortfolio = (p: ApiPortfolio): GalleryItem => ({
  id: p._id, title: p.title, alt: p.alt || p.title, category: p.category?.name ?? 'Other',
  slot: p.imageSlot || undefined, src: p.media?.url, featured: p.featured,
});

export function usePortfolio(): GalleryItem[] {
  const q = useQuery({ queryKey: ['portfolio'], queryFn: () => api<ApiPortfolio[]>('/portfolio?limit=100'), staleTime: STALE, retry: 1 });
  return q.data ? q.data.map(mapPortfolio) : (staticPortfolio as GalleryItem[]);
}

export function useCategories(): string[] {
  const q = useQuery({ queryKey: ['categories'], queryFn: () => api<ApiCategory[]>('/categories'), staleTime: STALE, retry: 1 });
  return q.data ? q.data.map((c) => c.name) : [...new Set(staticPortfolio.map((p) => p.category as string))];
}

// ---------- Testimonials ----------
export function useTestimonials(): Testimonial[] {
  const q = useQuery({ queryKey: ['testimonials'], queryFn: () => api<ApiTestimonial[]>('/testimonials'), staleTime: STALE, retry: 1 });
  return q.data ? q.data.map((t) => ({ name: t.name, occasion: t.occasion || undefined, quote: t.quote })) : staticTestimonials;
}
