import { launch, scrollThrough } from './lib.mjs';
const b = await launch(); const issues = [];
for (const [w, h] of [[375, 812], [390, 844], [768, 1024], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 1024, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  for (const r of ['/', '/services', '/portfolio', '/booking', '/contact']) {
    await p.goto('http://localhost:4180' + r, { waitUntil: 'load' }); await p.waitForTimeout(800); await scrollThrough(p);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) issues.push(`${w}${r}: horizontal scroll ${sw}`);
  }
  if (w < 1024) { await p.goto('http://localhost:4180/', { waitUntil: 'load' }); await p.waitForTimeout(800); await p.click('button[aria-label="Open menu"]'); await p.waitForTimeout(700);
    const ok = await p.locator('nav[aria-label="Mobile"]').isVisible(); await p.keyboard.press('Escape'); await p.waitForTimeout(400); const closed = !(await p.locator('nav[aria-label="Mobile"]').isVisible());
    if (!ok || !closed) issues.push(`${w}: menu open=${ok} closesOnEsc=${closed}`); }
  await ctx.close();
}
await b.close(); console.log(issues.length ? issues.join('\n') : 'no horizontal scroll, menu opens/closes at 375, 390, 768, 1440');
