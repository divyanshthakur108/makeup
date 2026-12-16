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
  slot?: string; // image key (see imageManifest.json / admin dashboard)
  src?: string; // or a raw photo path; if both are empty a tasteful placeholder is shown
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
  /** While true, stock photography is labelled as demonstration content. Set to false once Monia's own photos replace it. */
  demoContent: true,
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
  image: 'hero-bridal-red', // image slot (stock demo photo; replace via the admin dashboard)
};

export const services: Service[] = [
  { slug: 'bridal', title: 'Bridal Makeup', featured: true, short: 'Your wedding look, perfected.', description: 'Makeup designed for your wedding day, tailored to your outfit, your skin and the way you want to feel walking in.', image: 'bridal-smile' },
  { slug: 'engagement', title: 'Engagement Makeup', featured: true, short: 'Radiant for the moment you say yes.', description: 'A polished, photograph-ready look for your engagement ceremony and the celebrations around it.', image: 'engagement-glow' },
  { slug: 'party', title: 'Party Makeup', featured: true, short: 'Glamour for every occasion.', description: 'Makeup for parties, cocktail evenings, festive gatherings and special nights out.', image: 'party-colour' },
  { slug: 'reception', title: 'Reception Makeup', featured: true, short: 'An evening look with presence.', description: 'A refined evening look for your reception, built to shine in event lighting and photographs.', image: 'reception-gold' },
  { slug: 'hd', title: 'HD Makeup', short: 'Seamless on camera and in person.', description: 'A smooth, high-definition finish designed to look natural in close-up photography and video.', image: 'hd-portrait' },
  { slug: 'airbrush', title: 'Airbrush Makeup', short: 'A weightless, even finish.', description: 'An airbrushed application for a light, even, skin-like finish.', image: 'airbrush-natural' },
  { slug: 'hairstyling', title: 'Hairstyling', short: 'Hair to complete the look.', description: 'Hairstyling to complement your makeup and outfit, from soft waves to elegant updos.', image: 'hair-braid' },
];

export const portfolioCategories: ('All' | PortfolioCategory)[] = ['All', 'Bridal', 'Engagement', 'Party', 'Reception', 'HD & Airbrush', 'Hair'];

// Stock demonstration photos (see IMAGE_CREDITS.md). Replace with Monia's own work via the admin dashboard.
export const portfolio: PortfolioItem[] = [
  { id: 'bridal-pink-lehenga', slot: 'bridal-pink-lehenga', category: 'Bridal', title: 'Bridal look in pink', alt: 'Bridal look in pink' },
  { id: 'party-colour', slot: 'party-colour', category: 'Party', title: 'Colour-pop party look', alt: 'Colour-pop party look' },
  { id: 'bridal-gold-jewellery', slot: 'bridal-gold-jewellery', category: 'Bridal', title: 'Bridal gold and red', alt: 'Bridal gold and red' },
  { id: 'hair-bridal', slot: 'hair-bridal', category: 'Hair', title: 'Bridal hairstyle', alt: 'Bridal hairstyle' },
  { id: 'engagement-glow', slot: 'engagement-glow', category: 'Engagement', title: 'Soft engagement glow', alt: 'Soft engagement glow' },
  { id: 'bridal-full-length', slot: 'bridal-full-length', category: 'Bridal', title: 'Full bridal look', alt: 'Full bridal look' },
  { id: 'reception-gold', slot: 'reception-gold', category: 'Reception', title: 'Reception in gold', alt: 'Reception in gold' },
  { id: 'hd-portrait', slot: 'hd-portrait', category: 'HD & Airbrush', title: 'HD finish', alt: 'HD finish' },
  { id: 'bridal-smile', slot: 'bridal-smile', category: 'Bridal', title: 'Radiant bridal smile', alt: 'Radiant bridal smile' },
  { id: 'party-pink', slot: 'party-pink', category: 'Party', title: 'Pink-toned party look', alt: 'Pink-toned party look' },
  { id: 'engagement-garden', slot: 'engagement-garden', category: 'Engagement', title: 'Garden engagement look', alt: 'Garden engagement look' },
  { id: 'hair-braid', slot: 'hair-braid', category: 'Hair', title: 'Floral braid', alt: 'Floral braid' },
  { id: 'airbrush-natural', slot: 'airbrush-natural', category: 'HD & Airbrush', title: 'Natural airbrush finish', alt: 'Natural airbrush finish' },
  { id: 'bridal-detail', slot: 'bridal-detail', category: 'Bridal', title: 'Bridal eye detail', alt: 'Bridal eye detail' },
  { id: 'party-magenta', slot: 'party-magenta', category: 'Party', title: 'Magenta evening look', alt: 'Magenta evening look' },
  { id: 'bridal-side', slot: 'bridal-side', category: 'Bridal', title: 'Bridal in red', alt: 'Bridal in red' },
  { id: 'hero-bridal-red', slot: 'hero-bridal-red', category: 'Bridal', title: 'Bridal with red florals', alt: 'Bridal with red florals' },
];

/** Image slots shown in the homepage preview strip */
export const featuredPortfolio = ['bridal-smile', 'party-colour', 'hair-bridal', 'engagement-glow', 'reception-gold', 'hd-portrait'];

/** Add only genuine, paired photographs of the same client (with permission). Section is hidden while empty. */
export const beforeAfter: BeforeAfterPair[] = [];

export const about = {
  heading: 'Meet Monia',
  intro: 'Monia is a makeup artist who believes the most beautiful makeup looks like you, only more luminous.',
  body: [
    'Every face, outfit and occasion is different, so every look begins with listening. Monia works to enhance your natural features rather than mask them, so you feel confident and recognisably yourself.',
    'From intimate celebrations to grand weddings, the goal is always the same: a finish that feels effortless, photographs beautifully and lasts through your day.',
  ],
  image: 'studio-kit', // demo image of a makeup kit. Add Monia's own portrait when available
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
