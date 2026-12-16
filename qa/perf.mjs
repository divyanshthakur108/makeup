// Core Web Vitals-style lab measurements on the production build.
import { BASE, launch, save } from './lib.mjs';

const profiles = {
  'mobile (390px, 4x CPU slowdown, Fast 4G)': { viewport: { width: 390, height: 844 }, dsf: 2, cpu: 4, net: { latency: 150, down: (1.6 * 1024 * 1024) / 8, up: (750 * 1024) / 8 } },
  'desktop (1440px, no throttling)': { viewport: { width: 1440, height: 900 }, dsf: 1, cpu: 1, net: null },
};
const routes = ['/', '/services', '/portfolio', '/booking', '/contact'];
const browser = await launch();
const out = [];

for (const [label, p] of Object.entries(profiles)) {
  for (const route of routes) {
    const ctx = await browser.newContext({ viewport: p.viewport, deviceScaleFactor: p.dsf, isMobile: p.viewport.width < 500 });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    if (p.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
    if (p.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: p.net.latency, downloadThroughput: p.net.down, uploadThroughput: p.net.up });
    await page.addInitScript(() => {
      window.__m = { lcp: 0, cls: 0, longTasks: [], fcp: 0 };
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.longTasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
    });
    let bytes = 0; let js = 0; let reqs = 0; let img = 0;
    page.on('response', async (r) => { try { const len = Number((await r.allHeaders())['content-length'] || 0); bytes += len; reqs++; const u = r.url(); if (/\.js(\?|$)/.test(u)) js += len; if (/\.(avif|webp|jpe?g|png)/.test(u)) img += len; } catch { /* ignore */ } });
    await page.goto(BASE + route, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(4500);
    const m = await page.evaluate(() => {
      const tbt = window.__m.longTasks.filter(([s]) => s > (window.__m.fcp || 0)).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
      const nav = performance.getEntriesByType('navigation')[0];
      return { fcp: Math.round(window.__m.fcp), lcp: Math.round(window.__m.lcp), cls: +window.__m.cls.toFixed(4), tbt: Math.round(tbt), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) };
    });
    out.push({ profile: label, route, ...m, kb: Math.round(bytes / 1024), jsKb: Math.round(js / 1024), imgKb: Math.round(img / 1024), requests: reqs });
    await ctx.close();
  }
}
await browser.close();
save(process.argv[2] || 'perf.json', out);
console.table(out.map((o) => ({ profile: o.profile.split(' ')[0], route: o.route, 'FCP ms': o.fcp, 'LCP ms': o.lcp, CLS: o.cls, 'TBT ms': o.tbt, 'total KB': o.kb, 'JS KB': o.jsKb, 'img KB': o.imgKb, reqs: o.requests })));
