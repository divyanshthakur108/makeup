/** Starter content: the demonstration services/gallery the site launches with. No testimonials or prices are invented. */
export const SEED_SERVICES = [
  { slug: 'bridal', title: 'Bridal Makeup', featured: true, short: 'Your wedding look, perfected.', description: 'Makeup designed for your wedding day, tailored to your outfit, your skin and the way you want to feel walking in.', imageSlot: 'bridal-smile' },
  { slug: 'engagement', title: 'Engagement Makeup', featured: true, short: 'Radiant for the moment you say yes.', description: 'A polished, photograph-ready look for your engagement ceremony and the celebrations around it.', imageSlot: 'engagement-glow' },
  { slug: 'party', title: 'Party Makeup', featured: true, short: 'Glamour for every occasion.', description: 'Makeup for parties, cocktail evenings, festive gatherings and special nights out.', imageSlot: 'party-colour' },
  { slug: 'reception', title: 'Reception Makeup', featured: true, short: 'An evening look with presence.', description: 'A refined evening look for your reception, built to shine in event lighting and photographs.', imageSlot: 'reception-gold' },
  { slug: 'hd', title: 'HD Makeup', featured: false, short: 'Seamless on camera and in person.', description: 'A smooth, high-definition finish designed to look natural in close-up photography and video.', imageSlot: 'hd-portrait' },
  { slug: 'airbrush', title: 'Airbrush Makeup', featured: false, short: 'A weightless, even finish.', description: 'An airbrushed application for a light, even, skin-like finish.', imageSlot: 'airbrush-natural' },
  { slug: 'hairstyling', title: 'Hairstyling', featured: false, short: 'Hair to complete the look.', description: 'Hairstyling to complement your makeup and outfit, from soft waves to elegant updos.', imageSlot: 'hair-braid' },
];

export const SEED_CATEGORIES = [
  { name: 'Bridal', slug: 'bridal' },
  { name: 'Engagement', slug: 'engagement' },
  { name: 'Party', slug: 'party' },
  { name: 'Reception', slug: 'reception' },
  { name: 'HD & Airbrush', slug: 'hd-airbrush' },
  { name: 'Hair', slug: 'hair' },
];

/** [imageSlot, category slug, title, featured] */
export const SEED_PORTFOLIO: [string, string, string, boolean][] = [
  ['bridal-pink-lehenga', 'bridal', 'Bridal look in pink', false],
  ['party-colour', 'party', 'Colour-pop party look', true],
  ['bridal-gold-jewellery', 'bridal', 'Bridal gold and red', false],
  ['hair-bridal', 'hair', 'Bridal hairstyle', true],
  ['engagement-glow', 'engagement', 'Soft engagement glow', true],
  ['bridal-full-length', 'bridal', 'Full bridal look', false],
  ['reception-gold', 'reception', 'Reception in gold', true],
  ['hd-portrait', 'hd-airbrush', 'HD finish', true],
  ['bridal-smile', 'bridal', 'Radiant bridal smile', true],
  ['party-pink', 'party', 'Pink-toned party look', false],
  ['engagement-garden', 'engagement', 'Garden engagement look', false],
  ['hair-braid', 'hair', 'Floral braid', false],
  ['airbrush-natural', 'hd-airbrush', 'Natural airbrush finish', false],
  ['bridal-detail', 'bridal', 'Bridal eye detail', false],
  ['party-magenta', 'party', 'Magenta evening look', false],
  ['bridal-side', 'bridal', 'Bridal in red', false],
  ['hero-bridal-red', 'bridal', 'Bridal with red florals', false],
];
