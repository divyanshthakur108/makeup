# Mobile Optimization Report

Scope was kept to essential mobile, smoothness and speed fixes. Photos, branding, backend and booking/admin logic are unchanged.

## Fixed
| Area | Change |
|---|---|
| Blank photos on phones | Reveal animation started fully clipped, so the browser never saw the photo as visible (e.g. "Meet Monia"). Fixed in `Photo.tsx`. |
| Horizontal scrolling | Admin dashboard (grid track) and Contact cards overflowed at 320 px; fixed. Calendar toolbar and long Instagram handle heading no longer overflow. |
| Hero on phones | Smaller arch image and tighter spacing so headline and Book button show in the first screen (375–430 px); faces stay uncropped. Only 320×568 phones still show the button just below the fold. |
| Headings | Fluid sizes (`clamp`) so nothing overflows at 320 px. |
| Mobile menu | Escape closes it and returns focus; scroll lock; tested at 375/390/768. |
| Gallery | Swipe left/right verified on touch; category filters scroll sideways with 48 px targets. |
| Admin on phones | Section list is a swipeable pill strip, 40 px+ buttons, call/WhatsApp bars hidden on `/admin`. All 16 sections tested at 320–1440 px with no overflow. |
| Smooth scrolling | Lenis now loads only for mouse/trackpad users after first paint; touch and reduced-motion users keep native scrolling. |
| Performance | Smaller animation bundle (lightweight `m` components, drag feature loaded only for the gallery), parallax listeners only where used, below-the-fold sections skip rendering until near the viewport, hero image preloaded. |

## Results
- Responsive sweep: 10 widths (320, 360, 375, 390, 414, 430, 768, 1024, 1440, 1920) × 9 pages: 0 overflow/off-screen/tap-target issues; one known item (320×568 hero button below the fold).
- Final quick check at 375/390/768/1440: no horizontal scroll on home, services, portfolio, booking, contact; menu opens and closes.
- Automated: backend 57/57 tests, ESLint and TypeScript clean (both packages), UI suite 61/61, admin suite 23/23, security suite 55/55, axe contrast 0 violations, production build OK.
- Lighthouse (mobile, simulated slow 4G): services 92, portfolio 95, booking 96, contact 97; **home 81–91 across runs (median about 86)** with LCP about 3.2–3.8 s. Desktop 99–100. Accessibility 100, SEO 100. Home did not reliably reach 90 on mobile; runs varied widely when the machine was busy.
- Not done: a further hero fade-in tweak that might lower home LCP (skipped on request).

## Screenshots
`docs/screenshots/mobile-optimization/before` (375–1920) and `.../after` (320–1920, mobile menu, admin on phone and tablet).
