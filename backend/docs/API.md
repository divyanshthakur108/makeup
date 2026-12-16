# Monia Makeup Artist API

Base URL (development): `http://localhost:5050/api` (the Vite dev server proxies `/api` and `/uploads`, so the site calls `/api/...`).

All responses are JSON:

```jsonc
{ "success": true,  "data": <payload>, "meta": { "page": 1, "limit": 20, "total": 57, "pages": 3 } }  // meta only on lists
{ "success": false, "message": "Validation failed", "details": [{ "path": "phone", "message": "Enter a valid phone number" }] }
```

## Conventions

| Topic | Behaviour |
|---|---|
| Auth | `Authorization: Bearer <token>` from `POST /auth/login`. Tokens last `JWT_EXPIRES_IN` (default 12h) and are revoked when the password changes or the user is disabled. |
| Roles | `admin` (everything) and `editor` (content, media, appointments, messages). Users and site settings are admin-only. |
| Pagination | `?page=1&limit=20` (limit ≤ 100). Lists return `meta`. |
| Search | `?q=text` on admin lists (literal match, case-insensitive). |
| Status codes | 200/201 ok · 400 validation · 401 not signed in · 403 not allowed · 404 not found · 409 conflict (duplicate / still in use) · 413 too large · 415 wrong file type · 423 account locked · 429 rate limited · 500 server error |
| Rate limits (per IP / 15 min) | API 300 · sign-in 10 · public forms 10 (all configurable in `.env`) |
| Unknown fields | Ignored (stripped), so clients cannot set protected fields such as `status` on public forms. |
| Injection | Any JSON/query key containing `$` or `.` is rejected with 400. |

## Public endpoints (no sign-in)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Service + database status |
| GET | `/settings` | Website settings (contact details, hero text, `demoContent` flag) |
| GET | `/services` | Published services, ordered |
| GET | `/categories` | Gallery categories that contain published images |
| GET | `/portfolio?category=<slug>&featured=true&page&limit` | Published portfolio images (limit default 60) |
| GET | `/testimonials` | Published testimonials |
| GET | `/images` | Map of replaced built-in demo images `{ slot: { url, alt } }` |
| POST | `/appointments` | Appointment request |
| POST | `/inquiries` | Contact message |

### POST /appointments
```json
{ "name": "Priya Sharma", "phone": "+91 98765 43210", "email": "optional@example.com",
  "service": "bridal", "eventDate": "2027-02-14", "preferredTime": "10:30", "location": "Jalandhar", "message": "optional" }
```
`service` must be the slug of a published service or `"other"`. `eventDate` must be in the future (within 5 years). Returns `201 { data: { id, status: "pending" } }`.
`preferredTime` is optional, 24-hour `HH:MM`. A request is only a *request*: it is saved as `pending` and does not reserve the date until an admin confirms it.

### POST /inquiries
```json
{ "name": "Anita", "email": "anita@example.com", "phone": "optional", "message": "Do you travel for weddings?" }
```
At least one of `email` / `phone` is required. Returns `201`.

## Authentication

| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | `{ email, password }` → `{ token, user }`. 5 failed attempts lock the account for 15 minutes (423). |
| GET | `/auth/me` | Current user |
| PUT | `/auth/profile` | `{ name, email }` update own profile (409 if the email is taken) |
| POST | `/auth/change-password` | `{ currentPassword, newPassword }` → new `token`; all other sessions are signed out. Passwords need ≥ 10 chars, a letter and a number. |

## Admin endpoints (`/admin/...`, admin or editor)

Generic CRUD for each resource: `GET /admin/<r>` (list), `GET /admin/<r>/:id`, `POST /admin/<r>`, `PUT /admin/<r>/:id` (partial update), `DELETE /admin/<r>/:id`.

| Resource | Fields | Notes |
|---|---|---|
| `services` | `title*, slug, short, description, startingPrice, featured, published, order, imageSlot, media` | `slug` auto-generated and de-duplicated from the title. Filters: `published`, `featured`. |
| `categories` | `name*, slug, order` | Cannot delete while portfolio images use it (409). |
| `portfolio` | `title*, category* (id), alt, imageSlot, media, featured, published, order` | Filters: `category` (id or slug), `published`, `featured`. |
| `testimonials` | `name*, quote*, occasion, rating (1-5), published (default false), order` | Hidden until published. |
| `appointments` | list/get/delete + `PUT { status, adminNotes, eventDate, preferredTime, location }` | `status`: pending, confirmed, completed, cancelled. Filters: `status`, `q`, `from` / `to` (YYYY-MM-DD, event date). |

**Clash prevention.** A booking can only be set to `confirmed` once it has a `preferredTime`. Two confirmed bookings on the same date must be at least 3 hours apart (`APPOINTMENT_BLOCK_MINUTES`); otherwise the update returns `409` naming the clashing booking and nothing is changed. The same check runs when a confirmed booking is rescheduled. Pending, completed and cancelled bookings never block a slot.

| `inquiries` | list/get/delete + `PUT { status, adminNotes }` | `status`: new, read, replied, archived. |

`media` is the id of an uploaded file; `imageSlot` names a built-in demo photo. An uploaded `media` wins over `imageSlot`.

### Dashboard overview and calendar
| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | Booking counts by status, next upcoming bookings, new/recent messages and content counts |
| GET | `/admin/calendar?month=YYYY-MM` | Every booking whose event date falls in that month (max 500) |

### Media
| Method | Path | Description |
|---|---|---|
| POST | `/admin/media` | multipart: `image` (file) + optional `alt`. Returns the stored file `{ _id, url, width, height, size, ... }` |
| GET | `/admin/media?page&limit&q` | Library |
| PUT | `/admin/media/:id` | `{ alt }` edit the description |
| DELETE | `/admin/media/:id` | 409 if still used by a service or portfolio image |
| PUT | `/admin/images/:slot` | Replace a built-in demo photo (multipart `image`) |
| DELETE | `/admin/images/:slot` | Restore the original demo photo |

**Upload rules:** one file, JPG/PNG/WebP/AVIF only, at most `MAX_UPLOAD_MB` (default 8), at least 200×200 px. The real content is decoded (the declared type and file name are not trusted), metadata is stripped, large images are downsized and everything is stored as WebP under a server-generated name (`<uuid>.webp`). The original filename is kept only as sanitised display text.

### Admin-only
| Method | Path | Description |
|---|---|---|
| PUT | `/admin/settings` | Partial update of the website settings |
| GET/POST | `/admin/users` | List / create `{ email, name, password, role }` |
| PUT | `/admin/users/:id` | `{ name, role, active, password }`. Cannot remove the last active admin. |
| DELETE | `/admin/users/:id` | Cannot delete yourself or the last admin |

## Storage providers

`STORAGE_DRIVER=local` (default) writes to `UPLOAD_DIR` and serves `/uploads/<file>`. `STORAGE_DRIVER=s3` uses any S3-compatible bucket (AWS S3, Cloudflare R2, DigitalOcean Spaces, MinIO) via `S3_*` variables, with files under `uploads/` and URLs built from `S3_PUBLIC_URL`. To add another provider implement `StorageProvider` in `src/storage/index.ts`.

## Seeding

```bash
npm run seed:admin     # creates/updates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD in .env
npm run seed:content   # loads the starter services, categories and demo gallery into EMPTY collections
```

## Tests

```bash
npm test
```
Runs 40+ API tests (auth, roles, CRUD, validation, pagination, forms, uploads, security headers, CORS, rate limiting) against a separate database `monia_vitest_test` on the local MongoDB. The connection layer refuses to run tests against any database whose name does not end in `_test`, the test database is dropped before and after the run, and uploads go to a temporary folder. Set `TEST_MONGODB_URI` (must end in `_test`) to use a different server.
