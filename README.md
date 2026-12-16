# Monia Makeup Artist

Full-stack website: React + Vite + TypeScript + Tailwind + Framer Motion + React Router + TanStack Query (frontend) and Node + Express + TypeScript + MongoDB/Mongoose + JWT + Zod (backend).

## Structure
```
frontend/  src/{components/{layout,ui,common},pages,routes,lib,hooks,types,config}
backend/   src/{config,controllers,middleware,models,routes,schemas,utils}
```

## Setup
Requires Node >= 22.12 and a MongoDB instance.

```bash
cd backend  && npm install && cp .env.example .env   # then set JWT_SECRET (see file) and MONGODB_URI
cd frontend && npm install && cp .env.example .env
```

## Run
```bash
cd backend  && npm run dev   # http://localhost:5050  (GET /api/health)
cd frontend && npm run dev   # http://localhost:5180  (proxies /api -> backend)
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
`npm run dev | build | typecheck` in each package; backend also `npm start`.

## Frontend content (no code changes needed)
All copy, services, FAQs, gallery, testimonials and contact details live in `frontend/src/content/site.ts`.
- Add photos under `frontend/public/images/` and reference them (`hero.image`, `about.image`, `services[].image`, `portfolio[].src`). Until then, branded placeholders are shown.
- `testimonials`, `about.background` and `beforeAfter` are empty on purpose. They render only when you add genuine entries.
- `site.email`, `site.address`, `site.hours` and service `startingPrice` are hidden while empty.

## Brand assets
`frontend/src/assets/brand/` holds the SVG logo concepts (regenerate with `node scripts/build-logos.mjs` in `frontend/`). Screenshots of every page at desktop, tablet and mobile are in `docs/screenshots/`.
