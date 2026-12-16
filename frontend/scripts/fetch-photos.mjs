// Downloads the Unsplash demonstration photos listed in assets-source/photos.json (free Unsplash License)
// into assets-source/photos/. Originals are never modified or overwritten.
import fs from 'node:fs';
const list = JSON.parse(fs.readFileSync('assets-source/photos.json', 'utf8'));
fs.mkdirSync('assets-source/photos', { recursive: true });
for (const p of list) {
  const file = `assets-source/photos/${p.slug}.jpg`;
  if (fs.existsSync(file)) { console.log('skip', p.slug); continue; }
  const res = await fetch(`https://images.unsplash.com/${p.cdn}?w=1800&q=85&fm=jpg&fit=max`);
  if (!res.ok || !(res.headers.get('content-type') || '').startsWith('image/')) throw new Error(`${p.slug}: HTTP ${res.status}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  console.log('saved', p.slug);
}
