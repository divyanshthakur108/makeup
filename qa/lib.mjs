import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

export const BASE = process.env.BASE || 'http://localhost:4180';
export const WIDTHS = [375, 390, 768, 1024, 1440, 1920];
export const ROUTES = ['/', '/about', '/services', '/portfolio', '/booking', '/contact', '/faq', '/privacy', '/credits', '/this-page-does-not-exist'];
export const SHOTS = path.resolve(import.meta.dirname, '..', 'docs', 'screenshots', 'final');

export function chromePath() {
  const root = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright');
  const dir = fs.readdirSync(root).find((d) => d.startsWith('chromium-'));
  return path.join(root, dir, 'chrome-win64', 'chrome.exe');
}

export async function launch() {
  return chromium.launch({ executablePath: chromePath(), headless: true });
}

export const heights = { 375: 812, 390: 844, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };

/** Scrolls the whole page so lazy images and reveal animations fire. */
export async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, innerHeight * 0.7);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 450));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 300));
  });
}

export function attachWatchers(page, sink) {
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) sink.console.push(`${m.type()}: ${m.text().slice(0, 200)}`);
  });
  page.on('pageerror', (e) => sink.pageErrors.push(String(e).slice(0, 200)));
  page.on('requestfailed', (r) => sink.failed.push(`${r.method()} ${r.url().slice(0, 120)} ${r.failure()?.errorText}`));
  page.on('response', (r) => {
    if (r.status() >= 400) sink.badResponses.push(`${r.status()} ${r.request().method()} ${r.url().slice(0, 120)}`);
  });
}
export const newSink = () => ({ console: [], pageErrors: [], failed: [], badResponses: [] });

export function save(name, data) {
  fs.mkdirSync(path.resolve(import.meta.dirname, 'results'), { recursive: true });
  fs.writeFileSync(path.resolve(import.meta.dirname, 'results', name), JSON.stringify(data, null, 2));
}
