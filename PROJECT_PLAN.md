# PROJECT PLAN: Monia Makeup Artist

## Brand
- Name: Monia Makeup Artist · Phone/WhatsApp: +91 97801 76249 · Instagram: https://www.instagram.com/monia_makeupartist/
- Tone: elegant, warm, confident. Tagline (draft): "Beauty, composed."
- Palette (draft): Ivory `#FBF7F2`, Champagne gold `#C6A15B`, Plum `#4A2433`, Espresso `#1F1715`, Rose clay `#D9A79A`.
- Type (draft): Cormorant Garamond (display) + Jost/Inter (body). Self-hosted or Google Fonts.

## Tech choice (recommendation)
Static, fast, no backend: **HTML + modern CSS + vanilla JS** (or Astro if you prefer components). Deployable to Vercel/Netlify/GitHub Pages. Contact form -> WhatsApp deep link + optional Formspree email. Rationale: portfolio sites win on speed and SEO; no CMS needed yet.

## Sitemap
Home · About · Services (Bridal, Party, Engagement/Pre-wedding) · Portfolio · Pricing · Testimonials · Book / Contact (+ FAQ). Optional later: Blog, Academy.

## Home sections
Hero → Signature intro → Services cards → Featured portfolio strip → Why Monia (process) → Pricing teaser → Testimonials → Instagram → Booking CTA → Footer.

## Interactions
Scroll reveal (IntersectionObserver), image zoom hover, sticky translucent header, lightbox, smooth anchors, reduced-motion respect.

## Non-functional
Mobile-first, WCAG AA contrast, Lighthouse 90+, semantic HTML, local-business schema.org JSON-LD, OG tags, sitemap/robots, WebP images with lazy loading.

## Content needed from you
- Monia's photos (bridal/party/portraits) and logo, bio, services & real prices, studio address/city, hours, testimonials, preferred email.

## Phases
1. Design tokens + layout shell · 2. Home · 3. Inner pages · 4. Portfolio + lightbox · 5. Booking/WhatsApp · 6. SEO/perf/a11y · 7. QA across 360/768/1440 · 8. Deploy.

## Open questions
Tech stack OK? City/location for local SEO? Prices to publish? Academy/classes needed? Domain name?
