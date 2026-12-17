// Lighthouse runs (mobile default preset + desktop) against the production preview. Usage: node lh.mjs <label>
import { chromePath } from './lib.mjs';
import fs from 'node:fs';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
const label = process.argv[2] || 'run';
const BASE = process.env.BASE || 'http://localhost:4180';
const routes = (process.env.ROUTES || 'home,services,portfolio,booking,contact').split(',').map((r) => (r === 'home' ? '/' : '/' + r.replace(/^\//, '')));
const chrome = await chromeLauncher.launch({ chromePath: chromePath(), chromeFlags: ['--headless=new', '--no-sandbox'] });
const out = [];
for (const form of ['mobile', 'desktop']) for (const r of routes) {
  const cfg = form === 'desktop' ? { extends: 'lighthouse:default', settings: { formFactor: 'desktop', screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }, throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 } } } : undefined;
  const res = await lighthouse(BASE + r, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, cfg);
  const l = res.lhr; const a = l.audits; const sc = (k) => Math.round((l.categories[k].score ?? 0) * 100);
  out.push({ form, route: r, perf: sc('performance'), a11y: sc('accessibility'), bp: sc('best-practices'), seo: sc('seo'), fcp: Math.round(a['first-contentful-paint'].numericValue), lcp: Math.round(a['largest-contentful-paint'].numericValue), tbt: Math.round(a['total-blocking-time'].numericValue), cls: +a['cumulative-layout-shift'].numericValue.toFixed(3), si: Math.round(a['speed-index'].numericValue), kb: Math.round(a['total-byte-weight'].numericValue / 1024) });
  console.log(form, r, out.at(-1).perf, 'LCP', out.at(-1).lcp, 'TBT', out.at(-1).tbt, 'CLS', out.at(-1).cls);
}
await chrome.kill();
fs.mkdirSync('results', { recursive: true }); fs.writeFileSync(`results/lighthouse-${label}.json`, JSON.stringify(out, null, 1));
console.table(out);
