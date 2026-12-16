// Generates the Monia brand SVGs with lettering converted to outlined paths.
// Run: node scripts/build-logos.mjs   (output: src/assets/brand/)
import fs from 'node:fs';
import path from 'node:path';
import pkg from 'opentype.js';

const ot = pkg;
const load = (p) => {
  const b = fs.readFileSync(path.join('node_modules', p));
  return ot.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const serif = load('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff');
const serifItalic = load('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff');
const serifSemiItalic = load('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff');
const sans = load('@fontsource/jost/files/jost-latin-500-normal.woff');

/** Outlined text, centred on cx. Returns { d, w }. */
function text(font, str, size, cx, y, tracking = 0) {
  const scale = size / font.unitsPerEm;
  const adv = [...str].map((c) => font.charToGlyph(c).advanceWidth * scale);
  const w = adv.reduce((a, b) => a + b, 0) + tracking * (str.length - 1);
  let x = cx - w / 2;
  let d = '';
  [...str].forEach((c, i) => {
    d += font.charToGlyph(c).getPath(x, y, size).toPathData(2);
    x += adv[i] + tracking;
  });
  return { d, w };
}

const THEMES = {
  light: { bg: '#FBF7F2', ink: '#2B2B2D', tag: '#8F7230', g1: '#D8B976', g2: '#B08D45' },
  dark: { bg: '#2B2B2D', ink: '#FBF7F2', tag: '#D9BE82', g1: '#EAD6A6', g2: '#C6A15B' },
  transparent: { bg: null, ink: '#2B2B2D', tag: '#8F7230', g1: '#D8B976', g2: '#B08D45' },
  'transparent-reverse': { bg: null, ink: '#FBF7F2', tag: '#D9BE82', g1: '#EAD6A6', g2: '#C6A15B' },
};
const GOLD = 'url(#gold)';
const defs = (t) =>
  `<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.g1}"/><stop offset="1" stop-color="${t.g2}"/></linearGradient></defs>`;
const svg = (w, h, t, title, body, desc) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t">\n` +
  `<title id="t">${title}</title>\n${defs(t)}\n${t.bg ? `<rect id="background" width="${w}" height="${h}" fill="${t.bg}"/>\n` : ''}${body}\n</svg>\n`;

const bloom = (cx, cy, s, fill, op = 0.55) => {
  let p = '';
  for (let i = 0; i < 8; i++)
    p += `<ellipse cx="0" cy="-22" rx="9" ry="22" transform="rotate(${i * 45})" fill="${fill}" fill-opacity="${op}" stroke="${fill}" stroke-width="0.8"/>`;
  return `<g id="bloom" transform="translate(${cx} ${cy}) scale(${s})">${p}<circle r="5" fill="${fill}"/></g>`;
};

// ---------- Concept 1: luxury M monogram ----------
function concept1(t) {
  const m = text(serif, 'M', 128, 200, 186);
  const name = text(serif, 'MONIA', 46, 200, 282, 16);
  const tag = text(sans, 'MAKEUP ARTIST', 12, 200, 314, 7);
  return svg(400, 360, t, 'Monia Makeup Artist - M monogram',
    `<g id="arch" fill="none" stroke="${GOLD}"><path stroke-width="2.4" d="M126 214V100a74 74 0 0 1 148 0v114z"/><path stroke-width="0.9" d="M136 214V100a64 64 0 0 1 128 0v114z"/></g>\n` +
    `<path id="monogram" fill="${t.ink}" d="${m.d}"/>\n<path id="wordmark" fill="${t.ink}" d="${name.d}"/>\n<path id="tagline" fill="${t.tag}" d="${tag.d}"/>`);
}
function favicon1() {
  const t = THEMES.dark; const m = text(serif, 'M', 30, 32, 46);
  return svg(64, 64, t, 'Monia favicon', `<rect width="64" height="64" rx="14" fill="${t.bg}"/><path fill="none" stroke="${GOLD}" stroke-width="1.6" d="M16 51V30a16 16 0 0 1 32 0v21z"/><path fill="${t.ink}" d="${m.d}"/>`);
}

// ---------- Concept 2: elegant typography ----------
function concept2(t) {
  const name = text(serifItalic, 'Monia', 128, 280, 128);
  const tag = text(sans, 'MAKEUP ARTIST', 15, 280, 182, 10);
  const y = 177, gap = 22, len = 70, x1 = 280 - tag.w / 2 - gap, x2 = 280 + tag.w / 2 + gap;
  return svg(560, 220, t, 'Monia Makeup Artist - typographic logo',
    `<path id="wordmark" fill="${t.ink}" d="${name.d}"/>\n<path id="tagline" fill="${t.tag}" d="${tag.d}"/>\n` +
    `<g id="rules" stroke="${GOLD}" stroke-width="1.2"><path d="M${x1 - len} ${y}H${x1}"/><path d="M${x2} ${y}H${x2 + len}"/></g>`);
}
function favicon2() {
  const t = THEMES.dark; const m = text(serifItalic, 'M', 46, 32, 44);
  return svg(64, 64, t, 'Monia favicon', `<rect width="64" height="64" rx="14" fill="${t.bg}"/><path fill="${t.ink}" d="${m.d}"/><path d="M22 51H42" stroke="${GOLD}" stroke-width="1.8" stroke-linecap="round"/>`);
}

// ---------- Concept 3: premium gold & feminine ----------
function concept3(t) {
  const name = text(serifSemiItalic, 'Monia', 96, 200, 278);
  const tag = text(sans, 'MAKEUP ARTIST', 13, 200, 318, 8);
  return svg(400, 350, t, 'Monia Makeup Artist - gold bloom logo',
    `<circle id="ring" cx="200" cy="100" r="84" fill="none" stroke="${GOLD}" stroke-width="1.2"/>\n${bloom(200, 100, 1.45, GOLD)}\n` +
    `<path id="wordmark" fill="${GOLD}" d="${name.d}"/>\n<path id="tagline" fill="${t.ink}" d="${tag.d}"/>`);
}
function favicon3() {
  const t = THEMES.dark;
  return svg(64, 64, t, 'Monia favicon', `<rect width="64" height="64" rx="14" fill="${t.bg}"/><circle cx="32" cy="32" r="25" fill="none" stroke="${GOLD}" stroke-width="1.2"/>${bloom(32, 32, 0.72, GOLD, 0.6)}`);
}

const out = 'src/assets/brand';
fs.mkdirSync(out, { recursive: true });
const concepts = [[1, concept1, favicon1], [2, concept2, favicon2], [3, concept3, favicon3]];
for (const [n, fn, fav] of concepts) {
  for (const [name, t] of Object.entries(THEMES)) fs.writeFileSync(`${out}/concept-${n}-${name}.svg`, fn(t));
  fs.writeFileSync(`${out}/concept-${n}-favicon.svg`, fav());
}
console.log('Wrote', fs.readdirSync(out).length, 'SVGs to', out);
