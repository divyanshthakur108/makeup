// Optimises assets-source/photos/*.jpg -> public/images/{slug}-{w}.{avif,webp}
// Originals in assets-source/ are never modified. Run: node scripts/build-images.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const list = JSON.parse(fs.readFileSync('assets-source/photos.json', 'utf8'));
const WIDTHS = [480, 960, 1600];
fs.mkdirSync('public/images', { recursive: true });

const manifest = {};
for (const p of list) {
  const src = `assets-source/photos/${p.slug}.jpg`;
  const meta = await sharp(src).metadata();
  const widths = WIDTHS.filter((w) => w <= meta.width);
  if (!widths.includes(meta.width) && meta.width < WIDTHS.at(-1)) widths.push(meta.width);
  for (const w of widths) {
    const base = sharp(src).rotate().resize({ width: w, withoutEnlargement: true });
    await base.clone().avif({ quality: 52, effort: 5 }).toFile(`public/images/${p.slug}-${w}.avif`);
    await base.clone().webp({ quality: 78 }).toFile(`public/images/${p.slug}-${w}.webp`);
  }
  const blur = await sharp(src).rotate().resize(20).webp({ quality: 40 }).toBuffer();
  const { dominant } = await sharp(src).stats();
  manifest[p.slug] = {
    width: meta.width, height: meta.height, widths,
    blur: `data:image/webp;base64,${blur.toString('base64')}`,
    color: `rgb(${dominant.r},${dominant.g},${dominant.b})`,
    alt: p.alt, category: p.category,
    credit: { photographer: p.photographer, url: `https://unsplash.com/photos/${p.unsplashId}`, source: 'Unsplash', license: 'Unsplash License' },
  };
  console.log('optimised', p.slug, widths.join('/'));
}
fs.writeFileSync('src/content/imageManifest.json', JSON.stringify(manifest, null, 1));

const rows = list.map((p) => `| ${p.slug} | [${p.unsplashId}](https://unsplash.com/photos/${p.unsplashId}) | ${p.photographer} | ${p.category} | ${p.alt} |`).join('\n');
fs.writeFileSync('IMAGE_CREDITS.md', `# Image sources and licences

All photographs below are **stock photography used as demonstration content**. They are **not Monia's work** and the people shown are **not Monia**. Replace each one with Monia's own photographs (see README, "Replacing images").

- Source: Unsplash (https://unsplash.com). Licence: the Unsplash License (https://unsplash.com/license) - free for commercial use, no permission required. No Unsplash+ (paid) images are used.
- Originals as downloaded are kept unmodified in \`assets-source/photos/\`. Optimised AVIF/WebP copies are generated into \`public/images/\` by \`node scripts/build-images.mjs\`.
- Selected and verified 2026-12-16: each is a free (non-Plus) photo, shows no watermark, and none was taken from the reference website.

| Slug | Unsplash page | Photographer | Category | Description |
|---|---|---|---|---|
${rows}
`);
console.log('manifest + IMAGE_CREDITS.md written');
