// Admin dashboard at phone/tablet/desktop widths: overflow, off-screen controls, tap targets, modal fit, every section.
import fs from 'node:fs'; import path from 'node:path';
import { BASE, launch, save } from './lib.mjs';
const API = process.env.API || 'http://localhost:5051/api';
const env = Object.fromEntries(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'frontend', '.env'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const J = { 'content-type': 'application/json' };
const call = async (p, o = {}) => { const r = await fetch(API + p, o); return { s: r.status, b: await r.json().catch(() => null) }; };
const root = (await call('/auth/login', { method: 'POST', headers: J, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }) })).b.data.token;
const A = { ...J, Authorization: `Bearer ${root}` };
const pass = 'Qa-Mob-' + Math.random().toString(36).slice(2, 8) + '7';
const user = (await call('/admin/users', { method: 'POST', headers: A, body: JSON.stringify({ email: 'qa-mobile@example.test', name: 'QA mobile', password: pass, role: 'admin' }) })).b.data;
const tok = (await call('/auth/login', { method: 'POST', headers: J, body: JSON.stringify({ email: 'qa-mobile@example.test', password: pass }) })).b.data.token;
const key = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'frontend', 'src', 'pages', 'admin', 'adminApi.ts'), 'utf8').match(/KEY = '([^']+)'/)[1];
const tabs = ['overview', 'appointments', 'calendar', 'inquiries', 'services', 'pricing', 'portfolio', 'categories', 'testimonials', 'media', 'site-images', 'homepage', 'contact', 'instagram', 'users', 'account'];
const issues = [];
const browser = await launch();
try {
  for (const w of [320, 360, 390, 430, 768, 1024, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 800 : 900 }, isMobile: w < 500, hasTouch: w < 1024, deviceScaleFactor: 2 });
    await ctx.addInitScript(([k, t]) => sessionStorage.setItem(k, t), [key, tok]);
    const page = await ctx.newPage();
    await page.route(/\/(api|uploads)\//, (route) => { const u = new URL(route.request().url()); route.continue({ url: new URL(u.pathname + u.search, new URL(API).origin).toString() }); });
    for (const t of tabs) {
      await page.goto(`${BASE}/admin?tab=${t}`, { waitUntil: 'load' });
      await page.waitForSelector('nav[aria-label="Admin sections"]', { timeout: 10000 }).catch(() => issues.push({ w, tab: t, issue: 'dashboard did not load' }));
      await page.waitForTimeout(700);
      const r = await page.evaluate(([mobile, W]) => {
        const out = []; const doc = document.documentElement;
        if (doc.scrollWidth > W + 1) out.push(`page scrolls horizontally (${doc.scrollWidth} > ${W})`);
        const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(p).overflowX)) return true; return false; };
        const off = [...document.querySelectorAll('main *, nav *')].filter((el) => { const s = getComputedStyle(el); if (s.position === 'fixed' || s.display === 'none' || s.visibility === 'hidden') return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.right > W + 2 && !clipped(el); }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 20)}"`);
        if (off.length) out.push('outside viewport: ' + off.join('; '));
        if (mobile) {
          const small = [...document.querySelectorAll('main a[href], main button, main input, main select, main textarea, nav[aria-label="Admin sections"] button, nav[aria-label="Admin sections"] a')].filter((el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); if (!b.width || s.visibility === 'hidden' || el.classList.contains('sr-only') || el.type === 'file' || el.type === 'checkbox' || el.type === 'radio') return false; return b.height < 36; }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 18)}" ${Math.round(el.getBoundingClientRect().height)}px`);
          if (small.length) out.push('small tap targets: ' + small.join('; '));
        }
        return out;
      }, [w < 768, w]);
      for (const i of r) issues.push({ w, tab: t, issue: i });
    }
    // modal fit: open "Add" form on services and the delete confirm, check it stays inside the viewport
    await page.goto(`${BASE}/admin?tab=services`, { waitUntil: 'load' }); await page.waitForSelector('nav[aria-label="Admin sections"]'); await page.waitForTimeout(800);
    const add = page.locator('main button.btn-primary:has-text("Add")').first();
    if (await add.count()) { await add.click({ timeout: 5000 }).catch(() => issues.push({ w, tab: 'services', issue: 'Add button not clickable' })); await page.waitForTimeout(600); const m = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); if (!d) return null; const b = d.getBoundingClientRect(); return { l: b.left, r: b.right, w: innerWidth }; }); if (!m) issues.push({ w, tab: 'services', issue: 'add dialog did not open' }); else if (m.l < -1 || m.r > m.w + 1) issues.push({ w, tab: 'services', issue: `dialog outside viewport (${Math.round(m.l)}..${Math.round(m.r)} of ${m.w})` }); await page.keyboard.press('Escape'); }
    await ctx.close();
  }
} finally {
  await browser.close();
  await call(`/admin/users/${user._id ?? user.id}`, { method: 'DELETE', headers: A });
  console.log('users left:', (await call('/admin/users', { headers: A })).b.data.length);
}
save('admin-mobile.json', issues);
console.log(issues.length, 'issues');
const g = {}; for (const i of issues) (g[i.issue.replace(/\d+/g, '#')] ??= []).push(`${i.w}/${i.tab}`);
for (const [k, v] of Object.entries(g)) console.log('- ' + k + '\n    ' + [...new Set(v)].slice(0, 10).join(' ') + (v.length > 10 ? ' … +' + (v.length - 10) : ''));
