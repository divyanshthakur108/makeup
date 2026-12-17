import { beforeAll, describe, expect, it } from 'vitest';
import { api, loginAs, png, useDb } from './helpers.js';

useDb();
let admin: Awaited<ReturnType<typeof loginAs>>;
let editor: Awaited<ReturnType<typeof loginAs>>;
beforeAll(async () => {
  admin = await loginAs('admin');
  editor = await loginAs('editor');
});

describe('services', () => {
  it('CRUD with slug generation, defaults preserved on update, and published-only public list', async () => {
    const created = await api().post('/api/admin/services').set(editor.auth).send({ title: 'Bridal Makeup', short: 'Short', featured: true, startingPrice: '', order: 1 });
    expect(created.status).toBe(201);
    expect(created.body.data.slug).toBe('bridal-makeup');
    const id = created.body.data._id;

    const dup = await api().post('/api/admin/services').set(editor.auth).send({ title: 'Bridal Makeup' });
    expect(dup.body.data.slug).toBe('bridal-makeup-2'); // auto-deduplicated

    // partial update must not reset other fields to defaults
    const upd = await api().put(`/api/admin/services/${id}`).set(editor.auth).send({ title: 'Bridal Makeup Deluxe' });
    expect(upd.status).toBe(200);
    expect(upd.body.data.featured).toBe(true);
    expect(upd.body.data.short).toBe('Short');

    await api().put(`/api/admin/services/${dup.body.data._id}`).set(editor.auth).send({ published: false });
    const pub = await api().get('/api/services');
    expect(pub.body.data.map((s: { slug: string }) => s.slug)).toEqual(['bridal-makeup']);
    expect((await api().get('/api/admin/services').set(editor.auth)).body.meta.total).toBe(2);

    expect((await api().delete(`/api/admin/services/${id}`).set(editor.auth)).status).toBe(200);
    expect((await api().get(`/api/admin/services/${id}`).set(editor.auth)).status).toBe(404);
  });

  it('validates input and ids', async () => {
    expect((await api().post('/api/admin/services').set(editor.auth).send({ title: 'x' })).status).toBe(400);
    expect((await api().post('/api/admin/services').set(editor.auth).send({ title: 'Valid', slug: 'Bad Slug!' })).status).toBe(400);
    expect((await api().get('/api/admin/services/not-an-id').set(editor.auth)).status).toBe(400);
    expect((await api().put('/api/admin/services/64b7f0f0f0f0f0f0f0f0f0f0').set(editor.auth).send({ title: 'Zzz' })).status).toBe(404);
  });

  it('paginates and searches', async () => {
    for (let i = 0; i < 5; i++) await api().post('/api/admin/services').set(editor.auth).send({ title: `Page Service ${i}`, order: 10 + i });
    const p1 = await api().get('/api/admin/services?limit=2&page=1&q=page service').set(editor.auth);
    expect(p1.body.data).toHaveLength(2);
    expect(p1.body.meta).toMatchObject({ page: 1, limit: 2, total: 5, pages: 3 });
    const p3 = await api().get('/api/admin/services?limit=2&page=3&q=page service').set(editor.auth);
    expect(p3.body.data).toHaveLength(1);
    expect((await api().get('/api/admin/services?limit=1000').set(editor.auth)).status).toBe(400);
    // regex characters in search are treated literally, not as a pattern
    expect((await api().get('/api/admin/services?q=.*').set(editor.auth)).body.data).toHaveLength(0);
  });
});

describe('categories and portfolio', () => {
  it('manages categories and portfolio items, and enforces references', async () => {
    const cat = await api().post('/api/admin/categories').set(editor.auth).send({ name: 'Bridal' });
    expect(cat.status).toBe(201);
    expect(cat.body.data.slug).toBe('bridal');
    expect((await api().post('/api/admin/categories').set(editor.auth).send({ name: 'Bridal' })).status).toBe(409);

    const bad = await api().post('/api/admin/portfolio').set(editor.auth).send({ title: 'Look', category: '64b7f0f0f0f0f0f0f0f0f0f0', imageSlot: 'bridal-smile' });
    expect(bad.status).toBe(400);

    const item = await api().post('/api/admin/portfolio').set(editor.auth).send({ title: 'Radiant look', category: cat.body.data._id, imageSlot: 'bridal-smile', featured: true });
    expect(item.status).toBe(201);

    // category in use cannot be deleted
    expect((await api().delete(`/api/admin/categories/${cat.body.data._id}`).set(editor.auth)).status).toBe(409);

    const pub = await api().get('/api/portfolio?category=bridal');
    expect(pub.body.data).toHaveLength(1);
    expect(pub.body.data[0].category.slug).toBe('bridal');
    expect((await api().get('/api/portfolio?category=unknown')).body.data).toHaveLength(0);
    expect((await api().get('/api/portfolio?featured=true')).body.data).toHaveLength(1);
    expect((await api().get('/api/categories')).body.data).toHaveLength(1);

    await api().put(`/api/admin/portfolio/${item.body.data._id}`).set(editor.auth).send({ published: false });
    expect((await api().get('/api/portfolio')).body.data).toHaveLength(0);
    expect((await api().get('/api/categories')).body.data).toHaveLength(0); // empty categories are hidden publicly

    await api().delete(`/api/admin/portfolio/${item.body.data._id}`).set(editor.auth);
    expect((await api().delete(`/api/admin/categories/${cat.body.data._id}`).set(editor.auth)).status).toBe(200);
  });

  it('links portfolio items to uploaded media and protects media that is in use', async () => {
    const cat = await api().post('/api/admin/categories').set(editor.auth).send({ name: 'Media Cat' });
    const up = await api().post('/api/admin/media').set(editor.auth).attach('image', await png(), { filename: 'look.png', contentType: 'image/png' });
    expect(up.status).toBe(201);
    const item = await api().post('/api/admin/portfolio').set(editor.auth).send({ title: 'Uploaded look', category: cat.body.data._id, media: up.body.data._id });
    expect(item.status).toBe(201);
    const pub = await api().get('/api/portfolio?category=media-cat');
    expect(pub.body.data[0].media.url).toMatch(/\/uploads\/.+\.webp$/);
    expect((await api().delete(`/api/admin/media/${up.body.data._id}`).set(editor.auth)).status).toBe(409);
    await api().delete(`/api/admin/portfolio/${item.body.data._id}`).set(editor.auth);
    expect((await api().delete(`/api/admin/media/${up.body.data._id}`).set(editor.auth)).status).toBe(200);
  });
});

describe('testimonials', () => {
  it('stay hidden until published', async () => {
    const t = await api().post('/api/admin/testimonials').set(editor.auth).send({ name: 'Test Client', quote: 'A lovely experience overall.', rating: 5 });
    expect(t.status).toBe(201);
    expect(t.body.data.published).toBe(false);
    expect((await api().get('/api/testimonials')).body.data).toHaveLength(0);
    await api().put(`/api/admin/testimonials/${t.body.data._id}`).set(editor.auth).send({ published: true });
    const pub = await api().get('/api/testimonials');
    expect(pub.body.data).toHaveLength(1);
    expect(pub.body.data[0].published).toBeUndefined();
    expect((await api().post('/api/admin/testimonials').set(editor.auth).send({ name: 'A', quote: 'short', rating: 9 })).status).toBe(400);
  });
});

describe('website settings', () => {
  it('serves defaults publicly; only admins can change them; validates values', async () => {
    const def = await api().get('/api/settings');
    expect(def.status).toBe(200);
    expect(def.body.data.demoContent).toBe(true);
    const upd = await api().put('/api/admin/settings').set(admin.auth).send({ tagline: 'New tagline', demoContent: false, email: 'hello@example.test' });
    expect(upd.status).toBe(200);
    const after = await api().get('/api/settings');
    expect(after.body.data).toMatchObject({ tagline: 'New tagline', demoContent: false, email: 'hello@example.test', businessName: 'Monia Makeup Artist' });
    expect((await api().put('/api/admin/settings').set(admin.auth).send({ whatsappNumber: '+91 abc' })).status).toBe(400);
    expect((await api().put('/api/admin/settings').set(admin.auth).send({ instagramUrl: 'javascript:alert(1)' })).status).toBe(400);
    const home = await api().put('/api/admin/settings').set(admin.auth).send({ heroEyebrow: 'Eyebrow', aboutHeading: 'About us', pricingNote: 'Call for a quote', ctaHeading: 'Book now' });
    expect(home.status).toBe(200);
    expect((await api().get('/api/settings')).body.data).toMatchObject({ heroEyebrow: 'Eyebrow', aboutHeading: 'About us', pricingNote: 'Call for a quote', ctaHeading: 'Book now' });
    expect((await api().put('/api/admin/settings').set(admin.auth).send({ unknownField: 'x', tagline: 'Kept' })).body.data.unknownField).toBeUndefined();
  });
});
