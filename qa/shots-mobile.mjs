import path from 'node:path'; import fs from 'node:fs'; import sharp from 'sharp';
import { BASE, launch, scrollThrough } from './lib.mjs';
const OUT = path.resolve(import.meta.dirname, '..', 'docs', 'screenshots', 'mobile-optimization', 'after');
fs.mkdirSync(OUT, { recursive: true });
const W = [320, 360, 375, 390, 414, 430, 768, 1024, 1440, 1920], H = { 320: 568, 360: 740, 375: 812, 390: 844, 414: 896, 430: 932, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };
const pages = { home: '/', portfolio: '/portfolio', booking: '/booking', contact: '/contact' };
const b = await launch(); let n = 0;
for (const w of W) { const ctx = await b.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: w < 500 ? 2 : 1, isMobile: w < 500, hasTouch: w < 1024 }); const p = await ctx.newPage();
  for (const [name, route] of Object.entries(pages)) { await p.goto(BASE + route, { waitUntil: 'load' }); await p.waitForTimeout(1200); await scrollThrough(p); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700);
    const buf = await p.screenshot({ fullPage: true }); await sharp(buf, { limitInputPixels: false }).resize({ width: Math.min(w, 1000) }).jpeg({ quality: 72, mozjpeg: true }).toFile(path.join(OUT, `${w}-${name}.jpg`)); n++; }
  if (w < 1024) { await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(900); await p.click('button[aria-label="Open menu"]'); await p.waitForTimeout(900); await sharp(await p.screenshot()).jpeg({ quality: 75 }).toFile(path.join(OUT, `${w}-menu.jpg`)); n++; }
  await ctx.close(); }
await b.close(); console.log(n, 'screenshots');
