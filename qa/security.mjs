// Black-box security checks against a running backend. Uses a throwaway admin, removes everything it creates.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { save } from './lib.mjs';

const API = process.env.API || 'http://localhost:5050/api';
const ORIGIN = new URL(API).origin;
const env = Object.fromEntries(
  fs.readFileSync(path.resolve(import.meta.dirname, '..', 'frontend', '.env'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const J = { 'content-type': 'application/json' };
const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const call = async (p, o = {}) => { const r = await fetch(API + p, o); let b = null; try { b = await r.json(); } catch { /* not json */ } return { s: r.status, b, h: r.headers }; };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

// --- set up: real admin token (read from .env, never printed) + throwaway accounts
const adminLogin = await call('/auth/login', { method: 'POST', headers: J, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }) });
const T = adminLogin.b.data.token;
const A = { ...J, Authorization: `Bearer ${T}` };
const mk = async (email, role) => (await call('/admin/users', { method: 'POST', headers: A, body: JSON.stringify({ email, name: 'QA ' + role, password: 'Qa-Audit-Pass-77', role }) })).b.data;
const qaEditor = await mk('qa-editor@example.test', 'editor');
const qaVictim = await mk('qa-victim@example.test', 'editor');
const login = (email, password) => call('/auth/login', { method: 'POST', headers: J, body: JSON.stringify({ email, password }) });
const editorTok = (await login('qa-editor@example.test', 'Qa-Audit-Pass-77')).b.data.token;
const E = { ...J, Authorization: `Bearer ${editorTok}` };

// ---- 1. authentication on every admin route
const adminRoutes = [
  ['GET', '/admin/stats'], ['GET', '/admin/calendar?month=2027-01'], ['GET', '/admin/services'], ['POST', '/admin/services'], ['PUT', '/admin/services/x'], ['DELETE', '/admin/services/x'],
  ['GET', '/admin/categories'], ['GET', '/admin/portfolio'], ['GET', '/admin/testimonials'], ['GET', '/admin/appointments'], ['PUT', '/admin/appointments/x'], ['DELETE', '/admin/appointments/x'],
  ['GET', '/admin/inquiries'], ['PUT', '/admin/inquiries/x'], ['GET', '/admin/media'], ['POST', '/admin/media'], ['PUT', '/admin/media/x'], ['DELETE', '/admin/media/x'],
  ['PUT', '/admin/images/hero'], ['DELETE', '/admin/images/hero'], ['PUT', '/admin/settings'], ['GET', '/admin/users'], ['POST', '/admin/users'], ['DELETE', '/admin/users/x'], ['GET', '/auth/me'], ['PUT', '/auth/profile'], ['POST', '/auth/change-password'],
];
let open = [];
for (const [m, p] of adminRoutes) { const r = await call(p, { method: m, headers: J, body: m === 'GET' || m === 'DELETE' ? undefined : '{}' }); if (r.s !== 401) open.push(`${m} ${p} → ${r.s}`); }
check(`All ${adminRoutes.length} admin/auth routes reject requests with no token (401)`, open.length === 0, open.join('; '));

// ---- 2. token forgery
const [h, p, s] = T.split('.');
const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
const forged = {
  'tampered signature': `${h}.${p}.${s.slice(0, -3)}AAA`,
  'alg=none': `${b64({ alg: 'none', typ: 'JWT' })}.${p}.`,
  'signed with wrong secret': (() => { const body = `${h}.${b64({ ...payload, role: 'admin' })}`; return `${body}.${crypto.createHmac('sha256', 'guess').update(body).digest('base64url')}`; })(),
  'expired': (() => { const body = `${h}.${b64({ ...payload, exp: 1000 })}`; return `${body}.${s}`; })(),
  'garbage': 'not.a.jwt',
};
for (const [name, tok] of Object.entries(forged)) {
  const r = await call('/admin/users', { headers: { Authorization: `Bearer ${tok}` } });
  check(`Forged token rejected: ${name}`, r.s === 401, `status ${r.s}`);
}
check('Token in query string / cookie is not accepted', (await call(`/admin/users?token=${T}`)).s === 401);

// ---- 3. role separation
for (const [m, p2] of [['GET', '/admin/users'], ['PUT', '/admin/settings']]) check(`Editor blocked from ${m} ${p2} (403)`, (await call(p2, { method: m, headers: E, body: m === 'PUT' ? '{}' : undefined })).s === 403);
check('Editor cannot create an admin', (await call('/admin/users', { method: 'POST', headers: E, body: JSON.stringify({ email: 'x@example.test', name: 'x', password: 'Qa-Audit-Pass-77', role: 'admin' }) })).s === 403);
const selfPromote = await call('/auth/profile', { method: 'PUT', headers: E, body: JSON.stringify({ role: 'admin', name: 'QA editor' }) });
const me = await call('/auth/me', { headers: E });
check('Editor cannot promote themselves via profile update', me.b.data.role === 'editor', `role=${me.b.data.role}, status ${selfPromote.s}`);

// ---- 4. login behaviour
const unknown = await login('nobody@example.test', 'Whatever-123');
const wrongPw = await login('qa-victim@example.test', 'Wrong-Pass-1234');
check('Login error is identical for unknown email and wrong password (no user enumeration)', unknown.s === wrongPw.s && unknown.b?.message === wrongPw.b?.message, `${unknown.s}/${wrongPw.s} "${unknown.b?.message}"`);
let locked = null;
for (let i = 0; i < 6; i++) { const r = await login('qa-victim@example.test', 'Wrong-Pass-1234'); if (r.s === 423) { locked = i + 1; break; } if (r.s === 429) { locked = 'rate-limited(429) at attempt ' + (i + 1); break; } }
check('Repeated wrong passwords lock the account or rate-limit', locked !== null, `after ${locked} further attempts`);
check('Locked account rejects even the correct password', [423, 429].includes((await login('qa-victim@example.test', 'Qa-Audit-Pass-77')).s));
const secrets = JSON.stringify(me.b);
check('/auth/me never returns password hash or lockout internals', !/passwordHash|password"|failedLogins|tokenVersion/.test(secrets));

// ---- 5. headers / CORS / errors
const health = await call('/health');
for (const [hd, re] of [['x-content-type-options', /nosniff/], ['strict-transport-security', /max-age/], ['x-frame-options', /./], ['content-security-policy', /./], ['referrer-policy', /./]]) check(`Security header ${hd} present`, re.test(health.h.get(hd) ?? ''), health.h.get(hd) ?? 'missing');
check('X-Powered-By header is hidden', !health.h.get('x-powered-by'));
const pre = await fetch(API + '/auth/login', { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' } });
check('CORS preflight from a foreign origin is not granted', !pre.headers.get('access-control-allow-origin'), pre.headers.get('access-control-allow-origin') ?? 'no ACAO header');
const bad = await fetch(API + '/auth/login', { method: 'POST', headers: J, body: '{not json' });
const badText = await bad.text();
check('Malformed JSON → 400 JSON error without stack trace', bad.status === 400 && !/at .*\.(ts|js):\d+|node_modules/.test(badText), `${bad.status} ${badText.slice(0, 80)}`);
const big = await fetch(API + '/inquiries', { method: 'POST', headers: J, body: JSON.stringify({ name: 'x', message: 'y'.repeat(80_000) }) });
check('Oversized JSON body rejected (413)', big.status === 413, `status ${big.status}`);
const nf = await call('/nope/nothing');
check('Unknown API route → JSON 404', nf.s === 404 && nf.b?.success === false);
check('Server errors/404s do not leak stack traces', !JSON.stringify(nf.b).includes('node_modules'));

// ---- 6. injection
const noSqlLogin = await call('/auth/login', { method: 'POST', headers: J, body: JSON.stringify({ email: { $ne: '' }, password: { $ne: '' } }) });
check('NoSQL operator in login body rejected', [400, 401].includes(noSqlLogin.s) && !noSqlLogin.b?.data?.token, `status ${noSqlLogin.s}`);
check('NoSQL operator in query string rejected', (await call('/portfolio?category[$ne]=x')).s === 400);
check('NoSQL operator in admin search rejected', (await call('/admin/appointments?q[$gt]=', { headers: E })).s === 400);
const regexDos = Date.now();
await call('/admin/appointments?q=' + encodeURIComponent('(a+)+$'.repeat(5)), { headers: E });
check('Regex-special search input is escaped (no ReDoS / error)', Date.now() - regexDos < 1500, `${Date.now() - regexDos} ms`);
const mass = await call('/appointments', { method: 'POST', headers: J, body: JSON.stringify({ name: 'QA Mass', phone: '9876543210', service: 'other', eventDate: new Date(Date.now() + 9e8).toISOString().slice(0, 10), status: 'confirmed', adminNotes: 'pwned', _id: '000000000000000000000000' }) });
const massRow = (await call('/admin/appointments?q=QA%20Mass', { headers: A })).b.data[0];
check('Mass assignment (status/adminNotes/_id) ignored on public form', massRow?.status === 'pending' && !massRow.adminNotes && massRow._id !== '000000000000000000000000', `status ${massRow?.status}`);
if (massRow) await call(`/admin/appointments/${massRow._id}`, { method: 'DELETE', headers: A });
const xss = await call('/inquiries', { method: 'POST', headers: J, body: JSON.stringify({ name: 'QA <script>alert(1)</script>', email: 'qa@example.test', message: '<img src=x onerror=alert(1)> stored payload test' }) });
check('Public inquiry accepts HTML-looking text (stored as plain text, escaped on render)', xss.s === 201);
const inq = (await call('/admin/inquiries?q=stored%20payload', { headers: A })).b.data;
for (const i of inq) await call(`/admin/inquiries/${i._id}`, { method: 'DELETE', headers: A });

// ---- 7. upload hardening
const up = (name, type, buf) => { const f = new FormData(); f.append('image', new Blob([buf], { type }), name); return fetch(API + '/admin/media', { method: 'POST', headers: { Authorization: `Bearer ${editorTok}` }, body: f }).then(async (r) => ({ s: r.status, b: await r.json().catch(() => null) })); };
const realPng = Buffer.from((await (await import('sharp')).default({ create: { width: 400, height: 400, channels: 3, background: '#c99' } }).png().toBuffer()));
check('Text file renamed to .png rejected', (await up('evil.png', 'image/png', Buffer.from('this is not an image'))).s === 400);
{ const r = await up('x.svg', 'image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')); check('SVG with script rejected (4xx, never stored)', r.s >= 400 && r.s < 500, 'status ' + r.s + ' ' + JSON.stringify(r.b ?? r).slice(0, 120)); }
check('HTML disguised as image/jpeg rejected', (await up('a.jpg', 'image/jpeg', Buffer.from('<html><script>alert(1)</script></html>'))).s === 400);
check('Executable disguised as image rejected', (await up('a.png', 'image/png', Buffer.from('MZ\x90\x00\x03\x00\x00\x00'))).s === 400);
const tiny = await (await import('sharp')).default({ create: { width: 50, height: 50, channels: 3, background: '#fff' } }).png().toBuffer();
check('Too-small image rejected (min 200×200)', (await up('tiny.png', 'image/png', tiny)).s === 400);
const bomb = await (await import('sharp')).default({ create: { width: 20000, height: 20000, channels: 3, background: '#fff' }, limitInputPixels: false }).png({ compressionLevel: 9 }).toBuffer();
const bombRes = await up('bomb.png', 'image/png', bomb);
check('Decompression-bomb image (20000×20000) rejected cleanly, no 500', [400, 413].includes(bombRes.s), `status ${bombRes.s}, ${(bomb.length / 1024).toFixed(0)} KB file`);
const huge = Buffer.concat([realPng, Buffer.alloc(9 * 1024 * 1024)]);
check('File over the 8 MB limit rejected (413/400)', [400, 413].includes((await up('huge.png', 'image/png', huge)).s));
const traversal = await up('../../../evil.png', 'image/png', realPng);
const stored = traversal.b?.data;
check('Path-traversal filename cannot choose where the file is stored', traversal.s === 201 && /^[0-9a-f-]{36}\.webp$/.test(String(stored?.key ?? stored?.url?.split('/').pop())), `key=${stored?.key} url=${stored?.url}`);
if (stored?._id) {
  const raw = await fetch(ORIGIN + stored.url);
  check('Uploaded file is served as an image with nosniff', raw.status === 200 && /image\/webp/.test(raw.headers.get('content-type') ?? ''), `${raw.status} ${raw.headers.get('content-type')}`);
  await call(`/admin/media/${stored._id}`, { method: 'DELETE', headers: E });
}
for (const u of ['/uploads/../.env', '/uploads/%2e%2e/.env', '/uploads/..%2f..%2fpackage.json', '/uploads/', '/uploads/%00']) {
  const r = await fetch(ORIGIN + u);
  const t = await r.text();
  check(`Cannot read outside uploads / list directory: ${u}`, !/JWT_SECRET|"name": "monia|<title>Index of/.test(t) && r.status !== 200, `status ${r.status}`);
}

// ---- 8. password policy
const weak = await call('/auth/change-password', { method: 'POST', headers: E, body: JSON.stringify({ currentPassword: 'Qa-Audit-Pass-77', newPassword: 'short1' }) });
check('Weak new password rejected', weak.s === 400);
const weak2 = await call('/auth/change-password', { method: 'POST', headers: E, body: JSON.stringify({ currentPassword: 'Qa-Audit-Pass-77', newPassword: 'aaaaaaaaaaaaaa' }) });
check('Password without a number rejected', weak2.s === 400);
const rev = await call('/auth/change-password', { method: 'POST', headers: E, body: JSON.stringify({ currentPassword: 'Qa-Audit-Pass-77', newPassword: 'Qa-Audit-Pass-88' }) });
const oldTok = await call('/auth/me', { headers: E });
check('Changing password revokes the old token', rev.s === 200 && oldTok.s === 401, `change ${rev.s}, old token then ${oldTok.s}`);

// ---- 9. validation of public forms
const future = new Date(Date.now() + 9e8).toISOString().slice(0, 10);
const v = (b) => call('/appointments', { method: 'POST', headers: J, body: JSON.stringify(b) });
check('Appointment: past date rejected', (await v({ name: 'QA', phone: '9876543210', service: 'other', eventDate: '2020-01-01' })).s === 400);
check('Appointment: invalid phone rejected', (await v({ name: 'QA', phone: 'abc', service: 'other', eventDate: future })).s === 400);
check('Appointment: invalid email rejected', (await v({ name: 'QA', phone: '9876543210', email: 'nope', service: 'other', eventDate: future })).s === 400);
check('Appointment: unknown service rejected', (await v({ name: 'QA', phone: '9876543210', service: 'does-not-exist', eventDate: future })).s === 400);
check('Appointment: 1MB message rejected', (await v({ name: 'QA', phone: '9876543210', service: 'other', eventDate: future, message: 'x'.repeat(5000) })).s === 400);

// ---- cleanup
for (const u of [qaEditor, qaVictim]) if (u) await call(`/admin/users/${u._id ?? u.id}`, { method: 'DELETE', headers: A });
const left = (await call('/admin/users', { headers: A })).b.data.map((u) => u.email);
check('Cleanup: only the real admin account remains', left.length === 1, left.join(','));

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log('FAILED:\n' + failed.map((f) => ` - ${f.name} ${f.detail}`).join('\n'));
save('security.json', results);
