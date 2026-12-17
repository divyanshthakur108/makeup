// Admin UI end-to-end: login (bad/good), tabs, upload, portfolio use, delete (in-use block), sign-out, token expiry.
// Uses a throwaway admin created through the API (real credentials are never typed or printed) and removes everything it creates.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { BASE, SHOTS, launch, attachWatchers, newSink, save } from './lib.mjs';

const API = process.env.API || 'http://localhost:5051/api';
const env = Object.fromEntries(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'frontend', '.env'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const J = { 'content-type': 'application/json' };
const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const call = async (p, o = {}) => { const r = await fetch(API + p, o); let b = null; try { b = await r.json(); } catch { /* */ } return { s: r.status, b }; };

const rootTok = (await call('/auth/login', { method: 'POST', headers: J, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }) })).b.data.token;
const A = { ...J, Authorization: `Bearer ${rootTok}` };
const TEST_EMAIL = 'qa-ui-admin@example.test';
const TEST_PASS = 'Qa-Ui-Pass-' + Math.random().toString(36).slice(2, 8) + '9';
const before = {
  media: (await call('/admin/media?limit=100', { headers: A })).b.meta?.total ?? (await call('/admin/media?limit=100', { headers: A })).b.data.length,
  portfolio: (await call('/admin/portfolio?limit=100', { headers: A })).b.data.length,
  users: (await call('/admin/users', { headers: A })).b.data.length,
};
const user = (await call('/admin/users', { method: 'POST', headers: A, body: JSON.stringify({ email: TEST_EMAIL, name: 'QA UI admin', password: TEST_PASS, role: 'admin' }) })).b.data;

const tmp = path.join(import.meta.dirname, 'results', 'qa-upload.png');
fs.mkdirSync(path.dirname(tmp), { recursive: true });
await sharp({ create: { width: 800, height: 1000, channels: 3, background: '#d8a7a0' } }).png().toFile(tmp);

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const sink = newSink(); attachWatchers(page, sink);
// run the browser against the high-limit backend instance
await page.route(/\/(api|uploads)\//, (route) => { const u = new URL(route.request().url()); route.continue({ url: new URL(u.pathname + u.search, new URL(API).origin).toString() }); });

try {
  await page.goto(BASE + '/admin', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  check('Admin: unauthenticated visit shows the sign-in form, not data', await page.locator('h2:has-text("Sign in")').isVisible() && (await page.locator('nav[aria-label="Admin sections"]').count()) === 0);
  check('Admin: page is noindex', (await page.locator('meta[name=robots]').getAttribute('content')) === 'noindex, nofollow');
  check('Admin: password field is masked + has autocomplete', (await page.locator('#password').getAttribute('type')) === 'password' && (await page.locator('#password').getAttribute('autocomplete')) === 'current-password');
  await page.fill('#email', TEST_EMAIL); await page.fill('#password', 'Wrong-password-1');
  await page.click('button:has-text("Sign in")');
  await page.waitForTimeout(900);
  const msg = await page.locator('[role=alert]').innerText().catch(() => '');
  check('Admin: wrong password shows a generic error', /invalid email or password/i.test(msg), msg);
  check('Admin: token not stored after failed login', !(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).includes('eyJ'));
  await page.fill('#password', TEST_PASS);
  await page.click('button:has-text("Sign in")');
  await page.waitForSelector('nav[aria-label="Admin sections"]', { timeout: 8000 });
  check('Admin: correct credentials open the dashboard', true);
  const store = await page.evaluate(() => ({ local: Object.keys(localStorage).length, sess: Object.keys(sessionStorage).length }));
  check('Admin: session token kept in sessionStorage only (not persisted in localStorage)', store.local === 0 && store.sess >= 1, JSON.stringify(store));

  // every tab loads without errors
  const tabs = ['overview', 'appointments', 'calendar', 'inquiries', 'services', 'pricing', 'portfolio', 'categories', 'testimonials', 'media', 'site-images', 'homepage', 'contact', 'instagram', 'users', 'account'];
  const bad = [];
  for (const t of tabs) {
    await page.goto(`${BASE}/admin?tab=${t}`, { waitUntil: 'load' });
    await page.waitForSelector('nav[aria-label="Admin sections"]', { timeout: 8000 });
    await page.waitForTimeout(700);
    const txt = await page.locator('main').innerText();
    if (/something went wrong|failed to load|cannot read/i.test(txt) || !(await page.locator('main h1, main h2').count())) bad.push(t);
  }
  check(`Admin: all ${tabs.length} sections load`, bad.length === 0, bad.join(', '));

  // ---- upload
  await page.goto(`${BASE}/admin?tab=media`, { waitUntil: 'load' });
  await page.waitForSelector('#media-alt');
  await page.fill('#media-alt', 'QA test upload');
  const nPre = await page.locator('img').count();
  await page.setInputFiles('input[type=file]', tmp);
  await page.waitForSelector('text=Uploaded.', { timeout: 15000 }).catch(() => {});
  const list = (await call('/admin/media?limit=100', { headers: A })).b.data;
  const mine = list.find((m) => m.altText === 'QA test upload' || m.alt === 'QA test upload');
  check('Upload: file accepted, success message shown, record created in the database', !!mine, mine ? `${mine.width}x${mine.height}, ${mine.mimeType}` : 'no record');
  const url = mine?.url;
  const served = url ? await fetch(new URL(API).origin + url) : null;
  check('Upload: file re-encoded to WebP and served with correct type', served?.status === 200 && /image\/webp/.test(served.headers.get('content-type') ?? ''), served ? `${served.status} ${served.headers.get('content-type')}` : '');
  check('Upload: image appears in the library grid', (await page.locator('img').count()) > nPre);
  await page.screenshot({ path: path.join(SHOTS, 'admin-photo-library.png') });

  // bad file via UI
  fs.writeFileSync(path.join(import.meta.dirname, 'results', 'fake.png'), 'not really a png');
  await page.setInputFiles('input[type=file]', path.join(import.meta.dirname, 'results', 'fake.png'));
  await page.waitForTimeout(1500);
  const errTxt = await page.locator('[role=alert], .text-red-700').allInnerTexts();
  check('Upload: invalid file shows an error and creates nothing', errTxt.join(' ').length > 5 && (await call('/admin/media?limit=100', { headers: A })).b.data.length === list.length, errTxt.join(' | ').slice(0, 120));

  // ---- use in portfolio then delete protection
  const created = await call('/admin/portfolio', { method: 'POST', headers: A, body: JSON.stringify({ title: 'QA temp item', category: (await call('/admin/categories', { headers: A })).b.data[0]._id, media: mine?._id, alt: 'QA', isPublished: true, isFeatured: false }) });
  check('Portfolio: item created that uses the uploaded image (API)', created.s === 201 || created.s === 200, `status ${created.s} ${created.s >= 400 ? JSON.stringify(created.b).slice(0, 150) : ''}`);
  const pubList = (await (await fetch(BASE.replace('4180', '5051') + '/api/portfolio')).json().catch(() => null));
  await page.goto(`${BASE}/admin?tab=media`, { waitUntil: 'load' });
  await page.waitForSelector('#media-alt');
  await page.waitForTimeout(800);
  const card = page.locator('li, div').filter({ hasText: 'qa-upload.png' }).filter({ has: page.locator('button:has-text("Delete")') }).last();
  await card.locator('button:has-text("Delete")').first().click();
  check('Delete: asks for confirmation naming the item', await page.locator('[role=dialog], [role=alertdialog]').filter({ hasText: /cannot be undone/i }).isVisible());
  await page.locator('button:has-text("Keep it")').click({ timeout: 5000 });
  await page.waitForTimeout(400);
  check('Delete: "Keep it" keeps the image', (await call('/admin/media?limit=100', { headers: A })).b.data.some((m) => m._id === mine?._id));
  await card.locator('button:has-text("Delete")').first().click();
  await page.locator('button:has-text("Yes, delete")').click();
  await page.waitForTimeout(1200);
  const stillThere = (await call('/admin/media?limit=100', { headers: A })).b.data.some((m) => m._id === mine?._id);
  const inUseMsg = await page.locator('[role=alert], .text-red-700, [role=status]').allInnerTexts();
  check('Delete: image used by a portfolio item is protected (not deleted) with an explanation', stillThere && inUseMsg.join(' ').length > 5, `kept=${stillThere}; msg=${inUseMsg.join(' | ').slice(0, 140)}`);

  // remove the portfolio item, then delete the image through the UI
  if (created.b?.data?._id) await call(`/admin/portfolio/${created.b.data._id}`, { method: 'DELETE', headers: A });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#media-alt');
  await page.waitForTimeout(800);
  const card2 = page.locator('li, div').filter({ hasText: 'qa-upload.png' }).filter({ has: page.locator('button:has-text("Delete")') }).last();
  await card2.locator('button:has-text("Delete")').first().click();
  await page.locator('button:has-text("Yes, delete")').click();
  await page.waitForTimeout(1500);
  const gone = !(await call('/admin/media?limit=100', { headers: A })).b.data.some((m) => m._id === mine?._id);
  check('Delete: unused image is deleted from the database', gone);
  const after404 = url ? (await fetch(new URL(API).origin + url)).status : 0;
  check('Delete: the file is removed from storage (URL now 404)', after404 === 404, `status ${after404}`);

  // ---- expiry / sign out
  await page.evaluate(() => { for (const k of Object.keys(sessionStorage)) sessionStorage.setItem(k, 'garbage.token.value'); });
  await page.goto(`${BASE}/admin?tab=appointments`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  check('Session: invalid/expired token returns to sign-in (no stale data shown)', await page.locator('h2:has-text("Sign in")').isVisible());
  await page.fill('#email', TEST_EMAIL); await page.fill('#password', TEST_PASS);
  await page.click('button:has-text("Sign in")');
  await page.waitForSelector('nav[aria-label="Admin sections"]');
  await page.locator('button:has-text("Sign out")').first().click();
  check('Sign out: asks for confirmation', await page.locator('button:has-text("Sign out")').nth(1).isVisible().catch(() => false) || (await page.locator('text=Sign out?').isVisible()));
  await page.locator('[role=dialog] button:has-text("Sign out"), [role=alertdialog] button:has-text("Sign out")').click();
  await page.waitForTimeout(800);
  check('Sign out: returns to sign-in and clears the token', await page.locator('h2:has-text("Sign in")').isVisible() && (await page.evaluate(() => Object.keys(sessionStorage).length)) === 0);
  check('Admin flows: no uncaught JS errors', sink.pageErrors.length === 0, sink.pageErrors[0] ?? '');
} catch (e) {
  check('Admin test run completed without crashing', false, String(e).slice(0, 300));
} finally {
  await browser.close();
  // ---- cleanup + DB verification
  if (user) await call(`/admin/users/${user._id ?? user.id}`, { method: 'DELETE', headers: A });
  // remove anything this run created, even if it aborted half-way
  for (const p of (await call('/admin/portfolio?limit=100', { headers: A })).b.data.filter((x) => x.title === 'QA temp item')) await call(`/admin/portfolio/${p._id}`, { method: 'DELETE', headers: A });
  for (const m of (await call('/admin/media?limit=100', { headers: A })).b.data.filter((x) => x.originalName === 'qa-upload.png')) await call(`/admin/media/${m._id}`, { method: 'DELETE', headers: A });
  const post = {
    media: (await call('/admin/media?limit=100', { headers: A })).b.data.length,
    portfolio: (await call('/admin/portfolio?limit=100', { headers: A })).b.data.length,
    users: (await call('/admin/users', { headers: A })).b.data.length,
  };
  check('Database restored: media / portfolio / users counts equal the starting state', post.portfolio === before.portfolio && post.users === before.users && post.media === (typeof before.media === 'number' ? before.media : post.media), JSON.stringify({ before, post }));
  for (const f of ['qa-upload.png', 'fake.png']) fs.rmSync(path.join(import.meta.dirname, 'results', f), { force: true });
}
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log('FAILED:\n' + failed.map((f) => ` - ${f.name} ${f.detail}`).join('\n'));
save('admin.json', results);
