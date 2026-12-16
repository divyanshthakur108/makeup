// Visits every public page at every width: layout, images, console, links, SEO, accessibility (axe).
import { AXE_SOURCE, BASE, ROUTES, WIDTHS, heights, launch, scrollThrough, attachWatchers, newSink, save } from './lib.mjs';

const browser = await launch();
const results = [];

for (const width of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width, height: heights[width] }, deviceScaleFactor: 1 });
  for (const route of ROUTES) {
    const page = await ctx.newPage();
    const sink = newSink();
    attachWatchers(page, sink);
    const entry = { width, route };
    try {
      const resp = await page.goto(BASE + route, { waitUntil: 'load', timeout: 45000 });
      entry.status = resp?.status();
      await page.waitForTimeout(700);
      await scrollThrough(page);
      await page.waitForTimeout(500);

      Object.assign(entry, await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = {};
        out.title = document.title;
        out.h1 = [...document.querySelectorAll('h1')].map((h) => h.innerText.slice(0, 60));
        out.horizontalOverflow = document.documentElement.scrollWidth > vw;
        out.overflowing = [...document.querySelectorAll('body *')]
          .filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && cs.position !== 'fixed' && (r.right > vw + 1 || r.left < -1); })
          .filter((el) => !el.closest('[aria-hidden="true"]') && !el.closest('.sr-only'))
          .slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} ${Math.round(el.getBoundingClientRect().left)}→${Math.round(el.getBoundingClientRect().right)}`);
        const imgs = [...document.images];
        out.images = imgs.length;
        out.brokenImages = imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src).slice(0, 5);
        out.missingAlt = imgs.filter((i) => !i.hasAttribute('alt')).length;
        out.blurry = imgs
          .filter((i) => i.naturalWidth && i.clientWidth > 40 && i.currentSrc && !/^data:/.test(i.currentSrc))
          .filter((i) => i.naturalWidth < i.clientWidth * 0.9)
          .map((i) => `${i.currentSrc.split('/').pop()} natural ${i.naturalWidth} < shown ${i.clientWidth}`).slice(0, 5);
        const tiny = [...document.querySelectorAll('a, button, input, select, textarea')]
          .filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && cs.visibility !== 'hidden' && !el.classList.contains('sr-only') && (r.height < 32 || r.width < 32) && !(el.tagName === 'A' && getComputedStyle(el).display === 'inline'); })
          .map((el) => `${el.tagName.toLowerCase()} "${(el.innerText || el.getAttribute('aria-label') || '').slice(0, 25)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
        out.smallTargets = tiny.slice(0, 6);
        out.links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
        out.emptyLinks = [...document.querySelectorAll('a')].filter((a) => !a.hasAttribute('href') || a.getAttribute('href') === '#').length;
        out.unnamedButtons = [...document.querySelectorAll('button, a')].filter((el) => !(el.innerText || '').trim() && !el.getAttribute('aria-label') && !el.querySelector('img[alt]:not([alt=""])')).length;
        const meta = (n, attr = 'name') => document.querySelector(`meta[${attr}="${n}"]`)?.getAttribute('content') || null;
        out.seo = {
          description: meta('description'), ogTitle: meta('og:title', 'property'), ogImage: meta('og:image', 'property'),
          canonical: document.querySelector('link[rel=canonical]')?.href || null, lang: document.documentElement.lang,
          jsonld: document.querySelectorAll('script[type="application/ld+json"]').length, robots: meta('robots'),
        };
        out.landmarks = { main: document.querySelectorAll('main').length, nav: document.querySelectorAll('nav').length, header: document.querySelectorAll('header').length, footer: document.querySelectorAll('footer').length };
        const levels = [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => Number(h.tagName[1]));
        out.headingSkips = levels.filter((l, i) => i > 0 && l - levels[i - 1] > 1).length;
        return out;
      }));

      // accessibility (axe-core)
      await page.evaluate(AXE_SOURCE);
      const axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } });
        return {
          violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(' ').slice(0, 90), help: v.help })),
          needsReview: r.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.length })),
        };
      });
      entry.axe = axe;
    } catch (e) {
      entry.error = String(e).slice(0, 200);
    }
    entry.watch = sink;
    results.push(entry);
    await page.close();
  }
  await ctx.close();
  console.log('done width', width);
}
await browser.close();
save('pages.json', results);

// ---- summary ----
const bad = (f) => results.filter(f).map((r) => `${r.width}${r.route}`);
console.log('\nHorizontal overflow:', bad((r) => r.horizontalOverflow));
console.log('Broken images:', results.filter((r) => r.brokenImages?.length).map((r) => `${r.width}${r.route} ${r.brokenImages}`));
console.log('Page errors:', results.filter((r) => r.watch.pageErrors.length).map((r) => `${r.width}${r.route} ${r.watch.pageErrors[0]}`));
const cons = new Set(); results.forEach((r) => r.watch.console.forEach((c) => cons.add(c)));
console.log('Console msgs (unique):', [...cons]);
const br = new Set(); results.forEach((r) => r.watch.badResponses.forEach((c) => br.add(c)));
console.log('4xx/5xx (unique):', [...br]);
const fl = new Set(); results.forEach((r) => r.watch.failed.forEach((c) => fl.add(c)));
console.log('Failed requests (unique):', [...fl]);
const ax = new Map(); results.forEach((r) => r.axe?.violations.forEach((v) => { const k = `${v.id} [${v.impact}] ${v.help}`; ax.set(k, (ax.get(k) ?? 0) + 1); }));
console.log('axe violations (pages×widths affected):', [...ax]);
