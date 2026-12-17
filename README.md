# Monia Makeup Artist

Full-stack website: React + Vite + TypeScript + Tailwind + Framer Motion + React Router + TanStack Query (frontend) and Node + Express + TypeScript + MongoDB/Mongoose + JWT + Zod (backend).

## Structure (one full-stack app)
```
package.json       the only package.json (all dependencies and scripts); one package-lock.json
frontend/          React + Vite website (source, configs, public assets)
backend/           Express + MongoDB API; in production it also serves the built website
scripts/dev.mjs    runs API + website together
vercel.json        Vercel Services config (needs revisiting for the single-package layout)
qa/                browser audit scripts (separate install, not part of the app)
docs/              screenshots and reports
```

## Setup
Requires Node >= 22.12 and a MongoDB instance.

```bash
npm install                                     # single install at the root
cp backend/.env.example backend/.env            # set JWT_SECRET (32+ chars), MONGODB_URI, admin login
cp frontend/.env.example frontend/.env
```

## Run
```bash
npm run dev      # development: open http://localhost:5180 (website; /api is proxied to the API on 5050)
npm run build    # compiles the API and builds the website into frontend/dist
npm start        # production: ONE URL, http://localhost:5050 serves the website and /api
npm test         # API tests (use a *_test database)
npm run lint     # lint both
npm run typecheck
npm run check:atlas   # connects using backend/.env.atlas.local (git-ignored) and lists collections/indexes
```

## Environment variables
Real values live only in untracked `.env` files. See `backend/.env.example` and `frontend/.env.example`. The backend refuses to start if `JWT_SECRET` is missing or shorter than 32 characters.

## API (so far)
| Method | Path | Auth |
|---|---|---|
| GET | /api/health | - |
| POST | /api/auth/login | - |
| GET | /api/auth/me | Bearer JWT |
| POST | /api/bookings | - (Zod validated) |
| GET | /api/bookings | Bearer JWT |

No admin user is seeded; create one yourself with a hashed password (a seed script is a planned step).

## Scripts
All scripts run from the repository root (see **Run**).

## Frontend content (no code changes needed)
All copy, services, FAQs, gallery, testimonials and contact details live in `frontend/src/content/site.ts`.
- Add photos under `frontend/public/images/` and reference them (`hero.image`, `about.image`, `services[].image`, `portfolio[].src`). Until then, branded placeholders are shown.
- `testimonials`, `about.background` and `beforeAfter` are empty on purpose. They render only when you add genuine entries.
- `site.email`, `site.address`, `site.hours` and service `startingPrice` are hidden while empty.

## Brand assets
`frontend/src/assets/brand/` holds the SVG logo concepts (regenerate with `node scripts/build-logos.mjs` in `frontend/`). Screenshots of every page at desktop, tablet and mobile are in `docs/screenshots/`.

## Backend, admin dashboard and API

The backend (`backend/`) provides secure admin login with roles, CRUD for services, portfolio, gallery categories, testimonials, appointment requests, contact messages, website settings and media uploads. Every public page and form on the site reads and writes through this API.

- **API reference:** `backend/docs/API.md`
- **Tests:** `cd backend && npm test` (isolated database, never touches real data)
- **First run:** set ADMIN_EMAIL and ADMIN_PASSWORD in `backend/.env`, then `npm run seed:admin` and `npm run seed:content`
- **Dashboard:** open `/admin` on the site and sign in. Manage enquiries, services, portfolio, photos, settings and team members from there.
- **Storage:** local disk in development; set `STORAGE_DRIVER=s3` plus the S3 variables for production object storage.

## Photography and replacing images

The site currently shows **licensed Unsplash stock photos as demonstration content**. They are not Monia's work and the people shown are not Monia. Sources and credits: `frontend/IMAGE_CREDITS.md` and the public `/credits` page. In the admin dashboard, **Site settings → demonstration photography** removes the labels once real photos are in.

- Originals are preserved in `frontend/assets-source/photos/`. `node scripts/fetch-photos.mjs` downloads them and `node scripts/build-images.mjs` creates AVIF + WebP sizes and the manifest.
- **Replace any photo from the dashboard:** *Demo photos* swaps a built-in image; *Media library* uploads new ones to use on services and portfolio items.

## Motion

Lenis smooth scroll, word-by-word heading reveals, curtain image reveals, subtle parallax, route transition, swipeable lightbox. All of it is disabled or reduced under `prefers-reduced-motion`.
