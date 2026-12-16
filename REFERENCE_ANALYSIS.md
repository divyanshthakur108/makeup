# Reference Analysis: kanikachanda.com

Explored with Chrome automation on 2026-12-16: Home, Portfolio, Bridal Makeover, Contact, Why Choose Us (plus link/DOM inspection). Observations are of *patterns*, not content to reuse.

> Limits of this analysis: the page-script inspection for fonts/libraries was blocked by the tool, so typography is judged visually. The window resize to 390px did not change the rendered viewport, so **mobile/tablet behaviour is unverified**. Please treat section 9 as an assumption to test during build.

## 1. Structure & navigation
- Sticky white top bar: logo (left), centered nav, search icon (right).
- Nav: Home · About · Services (dropdown: Bridal Makeover, Party Makeover) · Academy · Portfolio · Why Choose Us · Contact.
- Inner pages share a banner: blurred photo, big serif title, breadcrumb, vertical side tagline.
- Floating WhatsApp button (bottom-left), pink scroll-to-top square (bottom-right).
- "Book Now" links go to a separate `/book-an-appointment/` page.
- Site is WordPress-style, an academy-oriented business (training sections on About / Why Choose Us).

## 2. Homepage flow
1. Hero slider (pink bg, serif headline "Professional makeup by KANIKA", numbered 01/02 vertical pager, tan placeholder blocks where images load).
2. Intro / About teaser with Read More.
3. Dark (near-black) section: "Top Professional Makeup Artist In Gurgaon" + pink Read More.
4. Two framed service cards (Bridal / Party) with text baked into the photos.
5. About-the-artist story + YouTube video link.
6. Pricing: Bridal ₹28,000 / Party ₹12,000, with location/outstation tiers.
7. Testimonials carousel (long text; items duplicated).
8. "Brands we use" logos, Instagram feed + Follow CTA.

## 3. Visual system
- **Palette:** blush pink `#F7E6EE`-ish, near-black `#151515`, hot pink/magenta accent `#F0407A`-ish, tan `#DFBA9F`-ish, white.
- **Type:** high-contrast didone serif for headings (Prata/Playfair-like), clean geometric sans for nav/buttons, uppercase small nav.
- **Buttons:** solid pink rectangles with a thin leading line, uppercase label.
- **Spacing:** generous; wide margins; asymmetric hero.

## 4. Imagery
- Real bridal/party portraits, studio shots; text overlaid *inside* the image files (bad for SEO, a11y and responsiveness).
- Images appear lazy-loaded with no skeleton: the hero is visibly empty/tan blocks for seconds.

## 5. Motion
- Hero slider with numbered pager; heading fade/color reveal on scroll (dark heading faded in); hover underline on nav; strike-through active nav state.
- No notable page transitions.

## 6. Services
Bridal and Party only on-site, with a long "Why choose us" copy block (consultation, artists, hairstyling, premium products). Pricing is shown openly.

## 7. Portfolio
Two-column large image grid under a banner; no categories, filters or lightbox observed.

## 8. Contact & booking
Contact page: intro copy, portrait, opening hours table (06:00-22:00), reCAPTCHA form. Booking is a separate page; WhatsApp float is the quickest channel.

## 9. Responsiveness (unverified)
Not tested at mobile width (see limitation). Desktop layout is fluid; to be verified later.

## 10. UX verdict
**Strengths:** clear nav, open pricing, strong social proof, WhatsApp access.
**Weaknesses:** slow/empty hero, text-in-image, duplicated testimonials, SEO keyword-stuffed copy, flat portfolio, hard-to-scan long text, pink-on-black contrast for small text, no booking inline.

## Opportunities for Monia (original identity)
- Quiet-luxury look: ivory, champagne gold, deep plum/espresso; refined serif display + light sans. Avoid the reference's hot pink/black.
- Cinematic full-bleed hero with fast-loading poster + subtle parallax.
- Real HTML text over imagery; WebP/AVIF, blur-up placeholders.
- Filterable masonry portfolio (Bridal / Party / Engagement / Editorial) with lightbox.
- Inline booking: multi-step enquiry form -> WhatsApp (+91 97801 76249) pre-filled message.
- Services as editorial cards with "from" pricing; testimonials as a calm single-card slider (deduplicated).
- Instagram section linking to @monia_makeupartist.
- Use only Monia's own photography (placeholders until supplied); no reference assets/copy/branding.
