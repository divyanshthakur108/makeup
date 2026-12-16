/**
 * Single source of truth for all site content.
 * Edit this file to change copy, contact details, services, gallery images, FAQs and testimonials.
 * Anything left empty ([] or '') is hidden or shown as a graceful "coming soon" state,
 * so no fabricated facts ever appear on the site.
 */

export interface Service {
  slug: string;
  title: string;
  short: string;
  description: string;
  featured?: boolean;
  image?: string; // e.g. '/images/services/bridal.jpg' (place files in /public/images)
  startingPrice?: string; // leave empty to show "Price on request"
}

export interface PortfolioItem {
  id: string;
  category: PortfolioCategory;
  title: string;
  alt: string;
  src?: string; // real photo path; if empty a tasteful placeholder is shown
}

export type PortfolioCategory = 'Bridal' | 'Engagement' | 'Party' | 'Reception' | 'HD & Airbrush' | 'Hair';

export interface BeforeAfterPair {
  id: string;
  title: string;
  before: string;
  after: string;
  alt: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  occasion?: string;
}

export interface Faq {
  q: string;
  a: string;
}

export const site = {
  name: 'Monia Makeup Artist',
  shortName: 'Monia',
  tagline: 'Beauty, composed.',
  description: 'Bridal and occasion makeup artistry by Monia.',
  phone: { display: '+91 97801 76249', tel: '+919780176249', whatsapp: '919780176249' },
  email: '', // add when available
  address: '', // add when available, shown on Contact page and footer only if set
  city: '', // add when available
  hours: '', // e.g. 'Mon-Sat, 10am - 7pm'. Hidden when empty
  instagram: { handle: '@monia_makeupartist', url: 'https://www.instagram.com/monia_makeupartist/' },
  whatsappMessage: "Hello Monia, I'd like to enquire about makeup services.",
  privacyUpdated: 'December 2026',
};

export const nav = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export const hero = {
  eyebrow: 'Monia Makeup Artist',
  headline: 'Beauty, composed.',
  subheadline: 'Bridal and occasion makeup, crafted around your features, your outfit and your story.',
  image: '', // full-width hero photograph, e.g. '/images/hero.jpg'
};

export const services: Service[] = [
  { slug: 'bridal', title: 'Bridal Makeup', featured: true, short: 'Your wedding look, perfected.', description: 'Makeup designed for your wedding day, tailored to your outfit, your skin and the way you want to feel walking in.' },
  { slug: 'engagement', title: 'Engagement Makeup', featured: true, short: 'Radiant for the moment you say yes.', description: 'A polished, photograph-ready look for your engagement ceremony and the celebrations around it.' },
  { slug: 'party', title: 'Party Makeup', featured: true, short: 'Glamour for every occasion.', description: 'Makeup for parties, cocktail evenings, festive gatherings and special nights out.' },
  { slug: 'reception', title: 'Reception Makeup', featured: true, short: 'An evening look with presence.', description: 'A refined evening look for your reception, built to shine in event lighting and photographs.' },
  { slug: 'hd', title: 'HD Makeup', short: 'Seamless on camera and in person.', description: 'A smooth, high-definition finish designed to look natural in close-up photography and video.' },
  { slug: 'airbrush', title: 'Airbrush Makeup', short: 'A weightless, even finish.', description: 'An airbrushed application for a light, even, skin-like finish.' },
  { slug: 'hairstyling', title: 'Hairstyling', short: 'Hair to complete the look.', description: 'Hairstyling to complement your makeup and outfit, from soft waves to elegant updos.' },
];

export const portfolioCategories: ('All' | PortfolioCategory)[] = ['All', 'Bridal', 'Engagement', 'Party', 'Reception', 'HD & Airbrush', 'Hair'];

// Placeholders until real photographs are supplied. Add `src` to any item to show the photo.
export const portfolio: PortfolioItem[] = [
  { id: 'p1', category: 'Bridal', title: 'Bridal look', alt: 'Bridal makeup look' },
  { id: 'p2', category: 'Engagement', title: 'Engagement look', alt: 'Engagement makeup look' },
  { id: 'p3', category: 'Party', title: 'Party look', alt: 'Party makeup look' },
  { id: 'p4', category: 'Reception', title: 'Reception look', alt: 'Reception makeup look' },
  { id: 'p5', category: 'HD & Airbrush', title: 'HD finish', alt: 'HD makeup finish' },
  { id: 'p6', category: 'Hair', title: 'Hairstyling', alt: 'Bridal hairstyling' },
  { id: 'p7', category: 'Bridal', title: 'Bridal detail', alt: 'Bridal makeup detail' },
  { id: 'p8', category: 'Party', title: 'Evening glam', alt: 'Evening party makeup' },
  { id: 'p9', category: 'Engagement', title: 'Soft glow', alt: 'Soft engagement makeup' },
];

/** Add only genuine, paired photographs of the same client (with permission). Section is hidden while empty. */
export const beforeAfter: BeforeAfterPair[] = [];

export const about = {
  heading: 'Meet Monia',
  intro: 'Monia is a makeup artist who believes the most beautiful makeup looks like you, only more luminous.',
  body: [
    'Every face, outfit and occasion is different, so every look begins with listening. Monia works to enhance your natural features rather than mask them, so you feel confident and recognisably yourself.',
    'From intimate celebrations to grand weddings, the goal is always the same: a finish that feels effortless, photographs beautifully and lasts through your day.',
  ],
  image: '', // artist portrait, e.g. '/images/monia.jpg'
  /** Add genuine qualifications / experience here. Section is hidden while empty. */
  background: [] as { title: string; detail: string }[],
  philosophy: [
    { title: 'Enhance, never mask', text: 'Makeup should reveal your best features, not hide who you are.' },
    { title: 'Designed around you', text: 'Your outfit, skin and occasion shape every decision.' },
    { title: 'Calm, considered care', text: 'A relaxed experience so you can simply enjoy the moment.' },
  ],
};

/** Add real testimonials only with the client's permission. Section shows a gentle empty state while empty. */
export const testimonials: Testimonial[] = [];

export const faqs: Faq[] = [
  { q: 'How do I book an appointment?', a: 'Send an enquiry through the Booking page, or message Monia directly on WhatsApp with your date, occasion and location. Monia will reply to confirm availability.' },
  { q: 'Which services are available?', a: 'Bridal, engagement, party and reception makeup, HD and airbrush makeup, and hairstyling. See the Services page for details.' },
  { q: 'Can I book for a location outside the studio?', a: 'Please mention your venue or city in your enquiry and Monia will confirm whether it is possible.' },
  { q: 'How far in advance should I enquire?', a: 'As early as you can, especially for wedding season and festive dates, so your date can be reserved.' },
  { q: 'What are your prices?', a: 'Pricing depends on the service, date and location. Send an enquiry and you will receive a personal quote.' },
  { q: 'Can I request a specific look?', a: 'Absolutely. Share reference photos and your outfit details in your enquiry so the look can be planned around you.' },
  { q: 'What is your cancellation or rescheduling policy?', a: 'Please ask when you enquire. Terms will be confirmed with you directly when your booking is arranged.' },
];

export const instagramTiles: { src?: string; alt: string }[] = Array.from({ length: 6 }, (_, i) => ({ alt: `Instagram post ${i + 1}` }));
