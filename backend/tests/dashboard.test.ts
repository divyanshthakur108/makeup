import { beforeAll, describe, expect, it } from 'vitest';
import { api, loginAs, png, useDb } from './helpers.js';

useDb();
let admin: Awaited<ReturnType<typeof loginAs>>;
let editor: Awaited<ReturnType<typeof loginAs>>;
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

beforeAll(async () => {
  admin = await loginAs('admin');
  editor = await loginAs('editor');
  await api().post('/api/admin/services').set(admin.auth).send({ title: 'Bridal', slug: 'bridal' });
});

describe('dashboard overview', () => {
  it('requires sign-in and reports counts by status', async () => {
    expect((await api().get('/api/admin/stats')).status).toBe(401);
    const make = (name: string, days: number) => api().post('/api/appointments').send({ name, phone: '9876543210', service: 'bridal', eventDate: inDays(days) });
    const a = (await make('Stats A', 10)).body.data;
    const b = (await make('Stats B', 20)).body.data;
    await make('Stats C', 30);
    await api().put(`/api/admin/appointments/${b.id}`).set(editor.auth).send({ status: 'confirmed', preferredTime: '10:00' });
    await api().put(`/api/admin/appointments/${a.id}`).set(editor.auth).send({ status: 'cancelled' });
    await api().post('/api/inquiries').send({ name: 'Anita', email: 'a@example.test', message: 'Hello there' });

    const res = await api().get('/api/admin/stats').set(editor.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.appointments).toMatchObject({ pending: 1, confirmed: 1, cancelled: 1, completed: 0 });
    expect(res.body.data.upcoming.map((x: { name: string }) => x.name)).toEqual(['Stats B', 'Stats C']); // cancelled excluded, soonest first
    expect(res.body.data.inquiries.new).toBe(1);
    expect(res.body.data.content.services).toBe(1);
  });
});

describe('appointment statuses, filters and calendar', () => {
  it('only accepts pending / confirmed / completed / cancelled', async () => {
    const id = (await api().post('/api/appointments').send({ name: 'Status', phone: '9876543210', service: 'other', eventDate: inDays(5) })).body.data.id;
    for (const s of ['pending', 'confirmed', 'completed', 'cancelled']) {
      expect((await api().put(`/api/admin/appointments/${id}`).set(editor.auth).send({ status: s, preferredTime: '10:00' })).body.data.status).toBe(s);
    }
    for (const s of ['new', 'contacted', 'done']) expect((await api().put(`/api/admin/appointments/${id}`).set(editor.auth).send({ status: s })).status).toBe(400);
  });

  it('can reschedule and filters by event date range', async () => {
    const id = (await api().post('/api/appointments').send({ name: 'Range Test', phone: '9876543210', service: 'other', eventDate: inDays(100) })).body.data.id;
    const to = inDays(101);
    const r = await api().put(`/api/admin/appointments/${id}`).set(editor.auth).send({ eventDate: to });
    expect(r.body.data.eventDate.slice(0, 10)).toBe(to);
    const hit = await api().get(`/api/admin/appointments?from=${inDays(100)}&to=${inDays(102)}`).set(editor.auth);
    expect(hit.body.data.map((x: { name: string }) => x.name)).toContain('Range Test');
    const miss = await api().get(`/api/admin/appointments?from=${inDays(200)}&to=${inDays(210)}`).set(editor.auth);
    expect(miss.body.data).toHaveLength(0);
    expect((await api().get('/api/admin/appointments?from=bogus').set(editor.auth)).status).toBe(400);
  });

  it('returns a month of bookings for the calendar', async () => {
    const date = inDays(60);
    await api().post('/api/appointments').send({ name: 'Calendar Test', phone: '9876543210', service: 'other', eventDate: date });
    const month = date.slice(0, 7);
    const res = await api().get(`/api/admin/calendar?month=${month}`).set(editor.auth);
    expect(res.status).toBe(200);
    expect(res.body.data.some((x: { name: string }) => x.name === 'Calendar Test')).toBe(true);
    expect(res.body.data.every((x: { eventDate: string }) => x.eventDate.startsWith(month))).toBe(true);
    expect((await api().get('/api/admin/calendar?month=2027-13').set(editor.auth)).status).toBe(400);
    expect((await api().get(`/api/admin/calendar?month=${month}`)).status).toBe(401);
  });
});

describe('profile and media editing', () => {
  it('updates own name/email and rejects an email that is taken', async () => {
    const me = await loginAs('editor');
    const other = await loginAs('editor');
    const ok = await api().put('/api/auth/profile').set(me.auth).send({ name: 'Monia', email: 'NEW-profile@example.test' });
    expect(ok.status).toBe(200);
    expect(ok.body.data).toMatchObject({ name: 'Monia', email: 'new-profile@example.test' });
    expect((await api().put('/api/auth/profile').set(me.auth).send({ email: other.user.email })).status).toBe(409);
    expect((await api().put('/api/auth/profile').set(me.auth).send({ email: 'not-an-email' })).status).toBe(400);
    expect((await api().put('/api/auth/profile').send({ name: 'x' })).status).toBe(401);
  });

  it('edits the alt text of an uploaded image', async () => {
    const up = await api().post('/api/admin/media').set(editor.auth).attach('image', await png(), { filename: 'a.png', contentType: 'image/png' });
    const id = up.body.data._id;
    const r = await api().put(`/api/admin/media/${id}`).set(editor.auth).send({ alt: 'Bride with gold jewellery' });
    expect(r.body.data.alt).toBe('Bride with gold jewellery');
    expect((await api().put(`/api/admin/media/${id}`).set(editor.auth).send({ alt: 'x'.repeat(300) })).status).toBe(400);
    await api().delete(`/api/admin/media/${id}`).set(editor.auth);
  });
});
