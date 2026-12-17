// Responsive sweep at 10 widths: overflow, off-screen elements, tap targets, fixed-bar overlap, hero fit, heading size.
import { BASE, ROUTES, launch, scrollThrough, save } from './lib.mjs';
const WIDTHS = [320, 360, 375, 390, 414, 430, 768, 1024, 1440, 1920];
const HEIGHTS = { 320: 568, 360: 740, 375: 812, 390: 844, 414: 896, 430: 932, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };
const routes = ROUTES.filter((r) => r !== '/this-page-does-not-exist');
const browser = await launch();
const issues = []; let loads = 0;
for (const w of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHTS[w] }, deviceScaleFactor: w < 500 ? 2 : 1, isMobile: w < 500, hasTouch: w < 1024 });
  const page = await ctx.newPage();
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'load' }); await page.waitForTimeout(900); await scrollThrough(page); loads++;
    const r = await page.evaluate(({ w, mobile }) => {
      const out = [];
      const doc = document.documentElement;
      if (doc.scrollWidth > w + 1) out.push(`page scrolls horizontally (${doc.scrollWidth} > ${w})`);
      // elements poking out of the viewport that no overflow:hidden ancestor clips
      const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (/(hidden|clip|auto|scroll)/.test(o.overflowX)) return true; } return false; };
      const off = [...document.querySelectorAll('body *')].filter((el) => { const s = getComputedStyle(el); if (s.position === 'fixed' || s.display === 'none' || s.visibility === 'hidden') return false; const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > w + 2 || b.left < -2) && !clipped(el); }).slice(0, 4).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} [${Math.round(el.getBoundingClientRect().left)}..${Math.round(el.getBoundingClientRect().right)}]`);
      if (off.length) out.push('elements outside viewport: ' + off.join('; '));
      // text overflow: hidden text inside boxes
      const txt = [...document.querySelectorAll('h1,h2,h3,p,a,button,span,li')].filter((el) => { const s = getComputedStyle(el); if (!el.textContent.trim() || s.display === 'inline') return false; return el.scrollWidth > el.clientWidth + 2 && /(hidden|clip)/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && !el.closest('.marquee,[aria-hidden=true]') && !el.classList.contains('sr-only') && !el.matches('.skip-link'); }).slice(0, 3).map((el) => el.textContent.trim().slice(0, 30));
      if (txt.length) out.push('text clipped: ' + txt.join(' | '));
      // tap targets
      if (mobile) {
        const small = [...document.querySelectorAll('a[href],button,input,select,textarea,summary')].filter((el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); if (!b.width || s.visibility === 'hidden' || el.closest('[aria-hidden=true]') || el.classList.contains('sr-only') || el.matches('.sr-only') || el.matches('.skip-link')) return false; const inline = s.display === 'inline' && el.tagName === 'A' && el.closest('p,li'); if (inline) return false; return b.height < 40 || b.width < 40; }).slice(0, 4).map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 22)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
        if (small.length) out.push('small tap targets: ' + small.join('; '));
        // sticky action bar must not hide the last content: body padding-bottom >= bar height
        const bar = document.querySelector('[data-mobile-bar], nav[aria-label="Quick actions"]');
        const fixedBottom = [...document.querySelectorAll('body *')].filter((el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.position === 'fixed' && b.bottom > innerHeight - 4 && b.height > 30 && b.height < 120 && b.width > innerWidth * 0.6; });
        window.scrollTo(0, document.documentElement.scrollHeight); 
        const footer = document.querySelector('footer'); const fb = footer.getBoundingClientRect();
        const lastLink = [...footer.querySelectorAll('a,p')].pop().getBoundingClientRect();
        const barTop = fixedBottom.length ? Math.min(...fixedBottom.map((e) => e.getBoundingClientRect().top)) : innerHeight;
        if (lastLink.bottom > barTop + 1) out.push(`fixed bottom bar covers the end of the page (last footer line bottom ${Math.round(lastLink.bottom)} > bar top ${Math.round(barTop)})`);
        window.scrollTo(0, 0);
      }
      return out;
    }, { w, mobile: w < 768 });
    for (const i of r) issues.push({ w, route, issue: i });
  }
  // hero must show headline + primary CTA in the first screen (home)
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(1800);
  const hero = await page.evaluate(() => { const cta = [...document.querySelectorAll('main a')].find((a) => /book appointment/i.test(a.textContent)); const h1 = document.querySelector('h1').getBoundingClientRect(); return { h1Bottom: Math.round(h1.bottom), ctaTop: Math.round(cta.getBoundingClientRect().top), ctaBottom: Math.round(cta.getBoundingClientRect().bottom), vh: innerHeight, h1Font: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize) }; });
  if (w < 768 && hero.ctaBottom > hero.vh - 70) issues.push({ w, route: '/', issue: `primary hero button below the first screen/behind the action bar (button bottom ${hero.ctaBottom}, viewport ${hero.vh})` });
  if (hero.h1Font > w * 0.2) issues.push({ w, route: '/', issue: `hero heading too large (${hero.h1Font}px)` });
  await ctx.close();
}
await browser.close();
save('responsive.json', issues);
console.log(loads, 'page loads;', issues.length, 'issues');
const grouped = {}; for (const i of issues) (grouped[i.issue.replace(/\d+/g, '#')] ??= []).push(`${i.w}${i.route}`);
for (const [k, v] of Object.entries(grouped)) console.log(`- ${k}\n    ${[...new Set(v)].slice(0, 12).join(' ')}${v.length > 12 ? ' … +' + (v.length - 12) : ''}`);
