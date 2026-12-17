import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { assertSafeKey, uploadRoot } from '../server/storage/index.js';
import { safeDisplayName } from '../server/services/media.js';
import { api, loginAs, png, useDb } from './helpers.js';

useDb();
let editor: Awaited<ReturnType<typeof loginAs>>;
beforeAll(async () => {
  editor = await loginAs('editor');
});

describe('media uploads', () => {
  it('stores a valid image as WebP with a server-generated name and serves it', async () => {
    const res = await api().post('/api/admin/media').set(editor.auth).field('alt', 'A look').attach('image', await png(600, 800), { filename: 'My Photo.PNG', contentType: 'image/png' });
    expect(res.status).toBe(201);
    const m = res.body.data;
    expect(m.key).toMatch(/^[0-9a-f-]{36}\.webp$/);
    expect(m.mime).toBe('image/webp');
    expect(m.originalName).toBe('My Photo.PNG');
    expect(m.width).toBe(600);
    expect(fs.existsSync(path.join(uploadRoot(), m.key))).toBe(true);
    const file = await api().get(m.url);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/webp');
    expect(file.headers['x-content-type-options']).toBe('nosniff');
    expect(file.headers['cross-origin-resource-policy']).toBe('cross-origin');
  });

  it('requires authentication', async () => {
    const res = await api().post('/api/admin/media').attach('image', await png(), { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(401);
  });

  it('rejects non-image types, spoofed content and corrupt files', async () => {
    const txt = await api().post('/api/admin/media').set(editor.auth).attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(txt.status).toBe(415);
    const html = await api().post('/api/admin/media').set(editor.auth).attach('image', Buffer.from('<script>alert(1)</script>'), { filename: 'x.png', contentType: 'image/png' });
    expect(html.status).toBe(400); // declared PNG, but content is not an image
    const svg = await api().post('/api/admin/media').set(editor.auth).attach('image', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), { filename: 'x.svg', contentType: 'image/svg+xml' });
    expect(svg.status).toBe(415);
    const gif = await sharp({ create: { width: 300, height: 300, channels: 3, background: '#fff' } }).gif().toBuffer();
    expect((await api().post('/api/admin/media').set(editor.auth).attach('image', gif, { filename: 'x.jpg', contentType: 'image/jpeg' })).status).toBe(415); // real format is GIF
  });

  it('rejects oversized files and tiny images, and requires the file field', async () => {
    const big = await sharp({ create: { width: 3000, height: 3000, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 60 } } }).png().toBuffer();
    expect(big.length).toBeGreaterThan(1024 * 1024);
    expect((await api().post('/api/admin/media').set(editor.auth).attach('image', big, { filename: 'big.png', contentType: 'image/png' })).status).toBe(413);
    expect((await api().post('/api/admin/media').set(editor.auth).attach('image', await png(50, 50), { filename: 's.png', contentType: 'image/png' })).status).toBe(400);
    expect((await api().post('/api/admin/media').set(editor.auth).field('alt', 'no file')).status).toBe(400);
    expect((await api().post('/api/admin/media').set(editor.auth).attach('wrongfield', await png(), { filename: 'a.png', contentType: 'image/png' })).status).toBe(400);
  });

  it('never uses the client filename for storage (path traversal / odd names)', async () => {
    const res = await api().post('/api/admin/media').set(editor.auth).attach('image', await png(), { filename: '../../etc/passwd<script>.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data.key).toMatch(/^[0-9a-f-]{36}\.webp$/);
    expect(res.body.data.originalName).not.toMatch(/[\\/<>]/);
    expect(fs.readdirSync(uploadRoot()).every((f) => /^[a-z0-9-]+\.webp$/.test(f))).toBe(true);
  });

  it('lists with pagination and deletes (file + record)', async () => {
    const up = await api().post('/api/admin/media').set(editor.auth).attach('image', await png(), { filename: 'del.png', contentType: 'image/png' });
    const list = await api().get('/api/admin/media?limit=2').set(editor.auth);
    expect(list.body.data.length).toBeLessThanOrEqual(2);
    expect(list.body.meta.total).toBeGreaterThanOrEqual(3);
    expect((await api().delete(`/api/admin/media/${up.body.data._id}`).set(editor.auth)).status).toBe(200);
    expect(fs.existsSync(path.join(uploadRoot(), up.body.data.key))).toBe(false);
  });
});

describe('built-in image slots', () => {
  it('replaces and restores a slot, cleaning old files', async () => {
    const a = await api().put('/api/admin/images/hd-portrait').set(editor.auth).attach('image', await png(), { filename: 'a.png', contentType: 'image/png' });
    expect(a.status).toBe(201);
    expect((await api().get('/api/images')).body.data['hd-portrait'].url).toBe(a.body.data.url);
    const b = await api().put('/api/admin/images/hd-portrait').set(editor.auth).attach('image', await png(500, 500), { filename: 'b.png', contentType: 'image/png' });
    expect(fs.existsSync(path.join(uploadRoot(), path.basename(a.body.data.url)))).toBe(false); // previous file removed
    expect((await api().delete('/api/admin/images/hd-portrait').set(editor.auth)).status).toBe(200);
    expect((await api().get('/api/images')).body.data['hd-portrait']).toBeUndefined();
    expect(fs.existsSync(path.join(uploadRoot(), path.basename(b.body.data.url)))).toBe(false);
  });
  it('rejects invalid slot names and anonymous access', async () => {
    expect((await api().put('/api/admin/images/Bad_Slot').set(editor.auth).attach('image', await png(), { filename: 'a.png', contentType: 'image/png' })).status).toBe(400);
    expect((await api().put('/api/admin/images/hd-portrait').attach('image', await png(), { filename: 'a.png', contentType: 'image/png' })).status).toBe(401);
  });
});

describe('storage helpers', () => {
  it('assertSafeKey rejects traversal and odd keys', () => {
    for (const k of ['../x.webp', 'a/b.webp', '..\\x.webp', 'x.png', '', '.hidden.webp', 'a..b.webp']) expect(() => assertSafeKey(k)).toThrow();
    expect(() => assertSafeKey('abc-123.webp')).not.toThrow();
  });
  it('safeDisplayName strips directories and control characters', () => {
    expect(safeDisplayName('../../a/b/photo.jpg')).toBe('photo.jpg');
    expect(safeDisplayName('C:\\Users\\x\\pic.png')).toBe('pic.png');
    expect(safeDisplayName('na<me>\u0000.png')).toBe('name.png');
  });
});
