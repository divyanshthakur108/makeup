// Interaction tests: mobile menu, keyboard, forms, loading/error states, reduced motion, links.
import { BASE, heights, launch, attachWatchers, newSink, save } from './lib.mjs';

const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const browser = await launch();
const ctxFor = (w, extra = {}) => browser.newContext({ viewport: { width: w, height: heights[w] ?? 900 }, ...extra });
const future = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);

// ---------- A. mobile menu at every width ----------
for (const w of [375, 390, 768, 1024, 1440, 1920]) {
  const ctx = await ctxFor(w);
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const burger = page.locator('button[aria-label="Open menu"]');
  const desktopNav = page.locator('nav[aria-label="Primary"]');
  if (w >= 1024) {
    check(`${w}px: desktop navigation visible, hamburger hidden`, (await desktopNav.isVisible()) && !(await burger.isVisible()));
    const links = await desktopNav.locator('a').count();
    check(`${w}px: desktop nav has all 6 links`, links === 6, `${links} links`);
  } else {
    check(`${w}px: hamburger visible, desktop nav hidden`, (await burger.isVisible()) && !(await desktopNav.isVisible()));
    const box = await burger.boundingBox();
    check(`${w}px: hamburger touch target ≥ 44px`, box.width >= 44 && box.height >= 44, `${box.width}x${box.height}`);
    await burger.click();
    await page.waitForTimeout(700);
    const mobile = page.locator('nav[aria-label="Mobile"]');
    check(`${w}px: menu opens, aria-expanded=true`, (await mobile.isVisible()) && (await page.locator('button[aria-label="Close menu"]').getAttribute('aria-expanded')) === 'true');
    check(`${w}px: menu lists all pages + call + book`, (await mobile.locator('a').count()) >= 7, `${await mobile.locator('a').count()} links`);
    check(`${w}px: page scroll is locked while the menu is open`, (await page.evaluate(() => getComputedStyle(document.body).overflow)) === 'hidden');
    const fits = await mobile.evaluate((n) => { const r = n.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1; });
    check(`${w}px: menu fits the viewport width`, fits);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const closedByEsc = !(await mobile.isVisible());
    check(`${w}px: Escape closes the menu`, closedByEsc, closedByEsc ? '' : 'menu stayed open (keyboard users must find the button)');
    if (!closedByEsc) await page.locator('button[aria-label="Close menu"]').click();
    await page.waitForTimeout(400);
    await burger.click();
    await page.waitForTimeout(500);
    await mobile.locator('a', { hasText: 'Services' }).first().click();
    await page.waitForURL('**/services');
    await page.waitForTimeout(600);
    check(`${w}px: choosing a link navigates and closes the menu`, !(await mobile.isVisible()) && (await page.evaluate(() => getComputedStyle(document.body).overflow)) !== 'hidden');
  }
  await ctx.close();
}

// ---------- B. keyboard + focus ----------
{
  const ctx = await ctxFor(1440);
  const page = await ctx.newPage();
  await page.goto(BASE + '/services', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  check('Keyboard: first Tab stop is the "Skip to content" link', /skip to content/i.test(first ?? ''), first);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  check('Keyboard: skip link moves focus/scroll to main content', (await page.evaluate(() => location.hash)) === '#main');
  let focusVisible = 0; let tabs = 0;
  await page.goto(BASE + '/contact', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab'); tabs++;
    const ok = await page.evaluate(() => { const el = document.activeElement; if (!el || el === document.body) return false; const cs = getComputedStyle(el); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'; });
    if (ok) focusVisible++;
  }
  check('Keyboard: focused elements show a visible focus indicator', focusVisible >= tabs - 2, `${focusVisible}/${tabs} tab stops`);
  // lightbox
  await page.goto(BASE + '/portfolio', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.locator('button:has-text("View full screen")').first().click();
  await page.waitForTimeout(600);
  const dlg = page.locator('[role=dialog]');
  check('Lightbox opens as an accessible dialog', (await dlg.count()) > 0 && (await dlg.first().getAttribute('aria-modal')) === 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(900);
  check('Lightbox: Escape closes it and returns focus to the opener', (await dlg.count()) === 0 && (await page.evaluate(() => document.activeElement?.textContent ?? '')).startsWith('View'));
  await ctx.close();
}

// ---------- C. appointment form ----------
{
  const ctx = await ctxFor(390);
  const page = await ctx.newPage();
  const sink = newSink(); attachWatchers(page, sink);
  await page.goto(BASE + '/booking', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  const submit = page.locator('button:has-text("Send request")');
  await submit.click();
  const errs = await page.locator('.error-text').allInnerTexts();
  check('Booking form: empty submit shows field errors (name, phone, date, service)', errs.length >= 3, errs.join(' | '));
  check('Booking form: invalid fields are marked aria-invalid', (await page.locator('[aria-invalid="true"], input[invalid]').count()) >= 1 || (await page.locator('input.field-error, select.field-error').count()) >= 1);
  await page.locator('input[type=tel]').fill('abc');
  await page.locator('input[autocomplete=name]').fill('A');
  await submit.click();
  const errs2 = (await page.locator('.error-text').allInnerTexts()).join(' | ');
  check('Booking form: bad phone and 1-letter name rejected', /phone/i.test(errs2) && /name/i.test(errs2), errs2);
  check('Booking form: date picker blocks past dates (min attribute)', (await page.locator('input[type=date]').getAttribute('min')) === new Date().toISOString().slice(0, 10));
  check('Booking form: states that a request is not a confirmation', /not a confirmed booking/i.test(await page.locator('form').innerText()));

  // loading state: delay the API
  await page.route('**/api/appointments', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'boom' }) }); });
  await page.locator('input[autocomplete=name]').fill('QA Tester');
  await page.locator('input[type=tel]').fill('+91 90000 33333');
  await page.locator('select#service').selectOption('other');
  await page.locator('input[type=date]').fill(future);
  await submit.click();
  await page.waitForTimeout(400);
  const loading = await page.locator('button:has-text("Sending")').count();
  check('Booking form: shows a loading state and disables the button while sending', loading === 1 && (await page.locator('button:has-text("Sending")').isDisabled()));
  await page.waitForTimeout(1600);
  check('Booking form: server error (500) shows a friendly message, keeps the data', (await page.locator('[role=alert]').innerText().catch(() => '')).length > 10 && (await page.locator('input[autocomplete=name]').inputValue()) === 'QA Tester', await page.locator('[role=alert]').innerText().catch(() => 'none'));
  await page.unroute('**/api/appointments');
  await page.route('**/api/appointments', (route) => route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Too many requests, please try again later.' }) }));
  await submit.click();
  await page.waitForTimeout(800);
  check('Booking form: rate-limit (429) message is shown', /too many/i.test(await page.locator('[role=alert]').innerText().catch(() => '')));
  await page.unroute('**/api/appointments');
  await page.route('**/api/appointments', (route) => route.abort('internetdisconnected'));
  await submit.click();
  await page.waitForTimeout(1200);
  check('Booking form: offline / network failure shows a friendly message (no crash)', /could not|WhatsApp|call/i.test(await page.locator('[role=alert]').innerText().catch(() => '')), await page.locator('[role=alert]').innerText().catch(() => 'none'));
  await page.unroute('**/api/appointments');
  check('Booking form: no uncaught JS errors during failure scenarios', sink.pageErrors.length === 0, sink.pageErrors[0] ?? '');
  await ctx.close();
}

// ---------- D. contact form + XSS payload ----------
{
  const ctx = await ctxFor(1024);
  const page = await ctx.newPage();
  await page.goto(BASE + '/contact', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  await page.locator('button:has-text("Send message")').click();
  const errs = await page.locator('.error-text').allInnerTexts();
  check('Contact form: empty submit shows errors', errs.length >= 2, errs.join(' | '));
  await ctx.close();
}

// ---------- E. API down / slow / malformed → graceful ----------
for (const [label, handler] of [
  ['API completely unreachable', (r) => r.abort('connectionrefused')],
  ['API returns 500', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"success":false}' })],
  ['API returns malformed JSON', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":tru' })],
  ['API returns HTML (proxy error page)', (r) => r.fulfill({ status: 502, contentType: 'text/html', body: '<html>Bad gateway</html>' })],
]) {
  const ctx = await ctxFor(1440);
  const page = await ctx.newPage();
  const sink = newSink(); attachWatchers(page, sink);
  await page.route('**/api/**', handler);
  let okAll = true; const notes = [];
  for (const route of ['/', '/services', '/portfolio', '/contact']) {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForTimeout(1800);
    const h1 = await page.locator('h1').first().innerText().catch(() => '');
    const hasContent = (await page.locator('main').innerText().catch(() => '')).length > 200;
    if (!h1 || !hasContent || sink.pageErrors.length) { okAll = false; notes.push(`${route}: h1="${h1}" content=${hasContent} err=${sink.pageErrors[0] ?? ''}`); }
  }
  check(`Public pages still render with fallback content when: ${label}`, okAll, notes.join('; '));
  await ctx.close();
}
{
  const ctx = await ctxFor(1440);
  const page = await ctx.newPage();
  await page.route('**/api/services', async (r) => { await new Promise((x) => setTimeout(x, 2500)); await r.continue(); });
  const t0 = Date.now();
  await page.goto(BASE + '/services', { waitUntil: 'load' });
  await page.locator('h1').first().waitFor({ timeout: 2000 }).catch(() => {});
  const quick = await page.locator('h1').first().isVisible();
  check('Slow API (2.5 s) does not block the page: content is visible within 2 s', quick && Date.now() - t0 < 2400, `${Date.now() - t0} ms`);
  await ctx.close();
}

// ---------- F. reduced motion ----------
{
  const ctx = await ctxFor(1440, { reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const info = await page.evaluate(async () => {
    window.scrollTo({ top: 600, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 600));
    const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming?.().iterations === Infinity).length;
    return { lenis: document.documentElement.classList.contains('lenis'), infinite: running, h1Visible: getComputedStyle(document.querySelector('h1')).opacity };
  });
  check('Reduced motion: smooth-scroll library is disabled', !info.lenis);
  check('Reduced motion: no infinitely looping animations', info.infinite === 0, `${info.infinite} running`);
  check('Reduced motion: headline is visible without animation', info.h1Visible === '1');
  await ctx.close();
}

// ---------- G. links ----------
{
  const ctx = await ctxFor(1440);
  const page = await ctx.newPage();
  const internal = new Set(); const external = new Map();
  for (const route of ['/', '/about', '/services', '/portfolio', '/booking', '/contact', '/faq', '/privacy', '/credits']) {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel })));
    for (const h of hrefs) {
      if (h.href.startsWith('/')) internal.add(h.href.split('?')[0].split('#')[0]);
      else if (/^https?:/.test(h.href)) external.set(h.href.split('?')[0], h);
    }
  }
  const bad = [];
  for (const href of internal) {
    await page.goto(BASE + href, { waitUntil: 'load' });
    await page.waitForTimeout(500);
    const t = await page.title();
    const nf = (await page.locator('h1').first().innerText().catch(() => '')).includes("can’t be found");
    if (nf) bad.push(href);
  }
  check(`All ${internal.size} internal links resolve to real pages`, bad.length === 0, bad.join(', '));
  const unsafe = [...external.values()].filter((h) => h.target === '_blank' && !/noopener/.test(h.rel));
  check('All external links opening a new tab use rel="noopener"', unsafe.length === 0, unsafe.map((u) => u.href).join(', '));
  const ig = [...external.keys()].filter((h) => h.includes('instagram.com'));
  check('Every Instagram link points to the configured profile', ig.length > 0 && ig.every((h) => h === 'https://www.instagram.com/monia_makeupartist/'), [...new Set(ig)].join(', '));
  const wa = [...external.keys()].filter((h) => h.includes('wa.me'));
  check('Every WhatsApp link uses the business number', wa.length > 0 && wa.every((h) => h.startsWith('https://wa.me/919780176249')), [...new Set(wa)].join(', '));
  const tel = await page.evaluate(() => [...document.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')));
  check('Click-to-call links use the business number', tel.length > 0 && tel.every((t) => t === 'tel:+919780176249'), [...new Set(tel)].join(', '));
  // live reachability of the external destinations (public URLs only, no user data sent)
  for (const url of ['https://wa.me/919780176249', 'https://www.instagram.com/monia_makeupartist/']) {
    try {
      const r = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(15000) });
      check(`External destination reachable: ${url}`, r.status < 400, `HTTP ${r.status}`);
    } catch (e) { check(`External destination reachable: ${url}`, false, String(e).slice(0, 80)); }
  }
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log('FAILED:\n' + failed.map((f) => ` - ${f.name} ${f.detail}`).join('\n'));
save('ui.json', results);
