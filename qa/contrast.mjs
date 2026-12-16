import { AXE_SOURCE, BASE, launch, scrollThrough } from './lib.mjs';
const browser = await launch();
const seen = new Map();
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  for (const route of ['/', '/about', '/services', '/portfolio', '/booking', '/contact', '/faq', '/privacy', '/credits']) {
    await page.goto(BASE + route, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(1500);
    await scrollThrough(page);
    await page.evaluate(AXE_SOURCE);
    const res = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: ['color-contrast', 'label-content-name-mismatch'] });
      const out = [];
      for (const v of r.violations) for (const n of v.nodes) {
        const d = n.any[0]?.data ?? {};
        out.push({ rule: v.id, target: n.target.join(' ').slice(0, 70), text: (n.html.replace(/<[^>]+>/g, '').trim() || n.html).slice(0, 40), fg: d.fgColor, bg: d.bgColor, ratio: d.contrastRatio, size: d.fontSize, need: d.expectedContrastRatio });
      }
      return { out, incomplete: r.incomplete.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ').slice(0, 60)} (${n.any[0]?.message?.slice(0, 50)})`)).slice(0, 6) };
    });
    for (const o of res.out) {
      const k = `${o.rule}|${o.target}|${o.fg}|${o.bg}`;
      if (!seen.has(k)) seen.set(k, { ...o, where: `${w}${route}` });
    }
    if (route === '/' && w === 1440) console.log('needs manual review (axe "incomplete"):', res.incomplete);
  }
}
await browser.close();
for (const o of seen.values()) console.log(`${o.rule} ${o.where}  "${o.text}"  ${o.target}  fg ${o.fg} bg ${o.bg} ratio ${o.ratio} (need ${o.need}) size ${o.size}`);
