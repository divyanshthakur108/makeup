# Monia Makeup Artist – Final Test Report

Audit scope: full website, admin dashboard, API, database operations, security, accessibility, SEO and performance.
Environment: Windows 11, local only (production build served by `vite preview` on :4180, Express API on :5050/:5051, local MongoDB). Chromium 1248 driven by Playwright; axe-core for accessibility. **Nothing was deployed or tested on a real host.**

## Verdict

All automated checks listed below pass on the final code. The site is **not declared production-ready**: it has never run on a real domain/HTTPS host, and the limitations at the end (deployment config, soft-404 status, mobile LCP on a throttled profile, unreviewed real photography, no customer email/SMS) still need decisions. It is a verified, release-candidate build for local/staging use.

## 1. Required checks (final run)

| Check | Result |
|---|---|
| Backend ESLint (`npm run lint`) | pass, 0 problems |
| Frontend ESLint | pass, 0 problems |
| TypeScript – backend `tsc --noEmit` | pass |
| TypeScript – frontend `tsc -b` | pass |
| Backend automated tests (Vitest, isolated `monia_vitest_test` DB) | **57 / 57 pass** (7 files) |
| Frontend production build | pass (no chunk-size warning) |
| Backend production build | pass |
| `npm audit --omit=dev` (both) | 0 vulnerabilities |
| Secret scan of tracked files | clean; `.env` not tracked |

## 2. Browser / UI tests

Widths tested: **375, 390, 768, 1024, 1440, 1920 px** × 10 routes (home, about, services, portfolio, booking, contact, faq, privacy, credits, 404) = 60 page loads.

| Area | Result |
|---|---|
| Horizontal overflow, broken images, blurry images | none at any width |
| Console errors/warnings, page errors, 4xx/5xx, failed requests | none (final run) |
| axe-core (WCAG 2 A/AA, 2.1, best-practice) | **0 violations** on all 60 loads |
| One H1 per page, unique titles, landmarks, `lang` | pass |
| Mobile menu (375/390/768): opens, `aria-expanded`, scroll lock, fits viewport, Esc closes, link navigates and closes | pass |
| Desktop nav (1024/1440/1920): 6 links, hamburger hidden | pass |
| Keyboard: skip link, visible focus on every stop, lightbox dialog + Esc + focus return | pass |
| Appointment form: empty/invalid input, past-date block, "request, not confirmation" notice, loading + disabled button, 500 / 429 / offline messages, data kept, no JS errors | pass |
| Contact form validation | pass |
| API down / 500 / malformed JSON / HTML error page: public pages still render fallback content | pass (4 scenarios) |
| Slow API (2.5 s) does not block rendering | pass |
| Reduced motion: smooth-scroll disabled, no infinite animations, headline visible | pass |
| Internal links (9 routes) resolve; external links use `rel=noopener` | pass |
| WhatsApp (`wa.me/919780176249`), Instagram profile, `tel:+919780176249` links correct everywhere | pass |
| External destinations reachable (WhatsApp, Instagram) | HTTP 200 both |
| Admin UI (23 checks): sign-in gate, noindex, wrong password, token in sessionStorage only, 16 sections load, upload → DB record → WebP served, invalid file rejected, delete confirmation / "Keep it", in-use image protected (409), unused image deleted from DB **and** storage, expired token → sign-in, sign-out | **23 / 23 pass** |
| DB state after admin test (media / portfolio / users counts) | identical to the start (throwaway data removed) |

## 3. Security tests (black-box, 55 checks) – 55 / 55 pass

401 on all 27 admin/auth routes without a token; forged JWTs (bad signature, `alg=none`, wrong secret, expired, garbage) rejected; token in query/cookie not accepted; editor blocked from admin-only routes and cannot self-promote; login errors identical for unknown user and wrong password; account lockout; no password hash in `/auth/me`; helmet headers (CSP, HSTS, nosniff, frame, referrer), `X-Powered-By` hidden; foreign-origin CORS not granted; malformed/oversized JSON handled without stack traces; NoSQL operator injection rejected (body, query, search); regex-special search safe; mass assignment ignored; stored HTML text is not executed; uploads: fake PNG, SVG, HTML-as-JPEG, executable, tiny image, 20000×20000 decompression bomb, >8 MB, path-traversal filename all handled safely; `/uploads` traversal attempts → 404; password policy; changing a password revokes old tokens; public-form validation.
Rate limiting verified on a default-limit instance: login returns 429 after 10 attempts, public forms after 10, with `Retry-After`.

## 4. Issues found and fixed

| # | Issue (verified) | Fix |
|---|---|---|
| 1 | **Admin confirm dialogs rendered trapped inside the photo card** (fixed-position modal inside a transformed ancestor: squeezed, partly off-screen, "Keep it" unclickable) | `Modal` now renders through a React portal |
| 2 | Colour contrast failures (3.3–4.4:1): gold text, grey help text, logo sub-label, large "01/02/03" numerals | Darkened `champagne-dark` (#8F7230→#745C24) and `charcoal-muted` (#76767B→#5E5E63); numerals use the dark gold. All ≥4.5:1 |
| 3 | Accessible names didn't contain visible text (logo, portfolio tiles, Instagram tiles) | Removed mismatching `aria-label`s; names now come from content plus screen-reader-only action text |
| 4 | Heading order (footer `h3` after `h1`; FAQ) | Footer headings → `h2`; FAQ accordion level configurable |
| 5 | Floating WhatsApp button outside any landmark | Wrapped in labelled `<aside>` |
| 6 | Footer "Image credits"/"Privacy" tap targets 16 px high | Padded to ≥44 px high hit area |
| 7 | Mobile menu did not close on Escape | Escape closes it and returns focus to the menu button |
| 8 | Lightbox/admin dialogs had no focus trap / focus return | New `useFocusTrap` hook |
| 9 | No `robots.txt`, sitemap, canonical, Open Graph, structured data; admin `noindex` only in component | `robots.txt` (blocks `/admin`, `/api/`), sitemap + absolute OG URLs generated at build when `VITE_SITE_URL` is set, per-page description/OG/canonical/JSON-LD `HealthAndBeautyBusiness` (name, phone, email, Instagram only – no invented address, rating or prices), 1200×630 `og-cover.jpg`, `noindex` on 404 and admin |
| 10 | 690 kB single JS bundle | Route-level lazy loading + vendor chunks (largest chunk now 210 kB, React) |
| 11 | React Router console warning (`HydrateFallback`) introduced by lazy routes | Added `hydrateFallbackElement` |
| 12 | No linter existed; 5 `react-hooks/set-state-in-effect` errors and 1 unused-var error | ESLint added to both packages; Header, Pricing, Settings, Users refactored to derived state |

Test-script faults (not product bugs) found along the way: wrong button label, wrong field name (`image` vs `media`), sharp pixel limit in the bomb generator – corrected in `qa/`.

## 5. Performance (lab, production build, local server)

| Profile | Route | FCP | LCP | CLS | TBT |
|---|---|---|---|---|---|
| Desktop 1440, no throttling | home | 0.54 s | 0.72 s | 0.001 | 0 ms |
| Desktop | services / portfolio / booking / contact | 0.39–0.51 s | 0.60–1.34 s | ≤0.004 | ≤42 ms |
| Mobile 390, 4× CPU, Fast 4G | home | 3.7 s | 4.1 s | 0 | 519 ms |
| Mobile | services / portfolio | 2.5–2.6 s | 2.5–2.6 s | ≤0.016 | 240–274 ms |
| Mobile | booking / contact | 2.6–2.8 s | 4.2–4.4 s | ≤0.07 | ≈80 ms |

Page weight 127–423 kB (images AVIF/WebP, responsive). Route splitting cut the entry chunk, but the **throttled-mobile LCP is still 4 s on home/booking/contact**, so it is only "needs improvement" there. Raw before/after data: `qa/results/perf-before.json`, `perf-after.json`.

## 6. Screenshots

`docs/screenshots/final/` – 46 JPEGs: home, about, services, portfolio, booking, contact, FAQ at desktop (1920, 1440), tablet (1024, 768) and mobile (390, 375), the open mobile menu at 375/390/768, and the admin photo library. (Full-page captures show the sticky mobile action bar mid-page; that is a screenshot artefact, it is fixed to the viewport bottom in use.)

## 7. Remaining limitations / not verified

- **Not deployed.** HTTPS, HSTS on the static host, real domain, `VITE_SITE_URL`, CORS allowlist, production Mongo, backups and monitoring are unconfigured/untested. The S3 storage driver was never exercised against a real bucket.
- **Soft 404:** unknown URLs return HTTP 200 with a "not found" page (SPA fallback) plus `noindex`. A real 404 status needs host-level config or pre-rendering.
- **SEO is client-rendered.** Titles/descriptions are set by JavaScript; crawlers that don't run JS see the static defaults. Pre-rendering was not done. Sitemap/canonical absolute URLs exist only after setting `VITE_SITE_URL`.
- **Mobile LCP** on slow-device profile is ~4 s on three routes (see §5). Lighthouse was not run; figures are from custom Chromium measurements.
- **Text over photography:** axe cannot judge text laid over images; I checked the hero and sections visually in screenshots only, at two widths.
- **Photography is stock "demonstration" content**, labelled as such, not Monia's work; real photos must be uploaded and reviewed. Business content (prices, address, testimonials, experience) is intentionally empty/configurable.
- **Instagram:** the gallery is a curated set linking to the profile; a live feed needs the user's API credentials (not provided).
- **No email/SMS/WhatsApp automation** to customers; the owner must act on requests from the dashboard. Two simultaneous confirmations could theoretically race past the 3-hour clash check (no DB-level lock).
- Admin token lives in `sessionStorage` (XSS-exposed by design trade-off; mitigated by CSP and no third-party scripts).
- Only Chromium was tested (no Firefox/Safari, no real devices, no screen reader run). External sites (Instagram/WhatsApp) were only checked for HTTP 200.
- The old folder `D:\Monia-Makeup-Artist` must be deleted manually (blocked by the tool).

## 8. How to re-run

```
cd frontend && npm run lint && npx tsc -b && npm run build && npm run preview   # :4180
cd backend  && npm run lint && npm run typecheck && npm test && npm run build
cd qa       && npm i && node pages.mjs && node ui.mjs && node contrast.mjs && node perf.mjs && node shots.mjs
# security/admin suites need a backend with raised rate limits (AUTH_RATE_LIMIT / FORM_RATE_LIMIT / API_RATE_LIMIT) on :5051
API=http://localhost:5051/api node security.mjs && node admin.mjs
```
Raw results: `qa/results/*.json`.
