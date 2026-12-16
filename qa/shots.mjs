import path from 'node:path';
import fs from 'node:fs';
import { BASE, SHOTS, heights, launch, scrollThrough } from './lib.mjs';
fs.mkdirSync(SHOTS, { recursive: true });
const sets = { desktop: [1920, 1440], tablet: [1024, 768], mobile: [390, 375] };
const routes = { home: '/', about: '/about', services: '/services', portfolio: '/portfolio', booking: '/booking', contact: '/contact', faq: '/faq' };
const browser = await launch();
const out = [];
for (const [kind, widths] of Object.entries(sets)) for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: heights[w] }, deviceScaleFactor: 1, isMobile: w < 500 });
  const page = await ctx.newPage();
  for (const [name, route] of Object.entries(routes)) {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await scrollThrough(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    const f = `${kind}-${w}-${name}.png`;
    await page.screenshot({ path: path.join(SHOTS, f), fullPage: true });
    out.push(f);
  }
  if (w < 1024) {
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await page.click('button[aria-label="Open menu"]');
    await page.waitForTimeout(800);
    const f = `${kind}-${w}-mobile-menu.png`;
    await page.screenshot({ path: path.join(SHOTS, f) });
    out.push(f);
  }
  await ctx.close();
}
await browser.close();
console.log(out.length, 'screenshots');
