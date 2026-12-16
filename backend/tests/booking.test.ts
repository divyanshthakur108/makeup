import { beforeAll, describe, expect, it } from 'vitest';
import { api, loginAs, useDb } from './helpers.js';

useDb();
let admin: Awaited<ReturnType<typeof loginAs>>;
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const DAY = inDays(40);

const request = (name: string, extra: Record<string, unknown> = {}) =>
  api().post('/api/appointments').send({ name, phone: '+91 97801 76249', service: 'bridal', eventDate: DAY, location: 'Test venue', ...extra });
const put = (id: string, body: Record<string, unknown>) => api().put(`/api/admin/appointments/${id}`).set(admin.auth).send(body);

beforeAll(async () => {
  admin = await loginAs('admin');
  await api().post('/api/admin/services').set(admin.auth).send({ title: 'Bridal', slug: 'bridal' });
});

describe('customer request', () => {
  it('saves the request as pending with the preferred time and requirements', async () => {
    const res = await request('Riya Sharma', { preferredTime: '10:30', message: 'Red lehenga, natural glam', email: '' });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
    const saved = (await api().get('/api/admin/appointments?q=Riya').set(admin.auth)).body.data[0];
    expect(saved).toMatchObject({ name: 'Riya Sharma', preferredTime: '10:30', message: 'Red lehenga, natural glam', status: 'pending' });
  });

  it('validates the time format, phone, date and service', async () => {
    expect((await request('Bad Time', { preferredTime: '25:99' })).status).toBe(400);
    expect((await request('Bad Time', { preferredTime: '9am' })).status).toBe(400);
    expect((await request('Bad Phone', { phone: 'abc' })).status).toBe(400);
    expect((await request('Past', { eventDate: '2020-01-01' })).status).toBe(400);
    expect((await request('No Service', { service: 'nonexistent' })).status).toBe(400);
    expect((await request('Time Optional')).status).toBe(201);
  });
});

describe('confirming without double-booking', () => {
  it('needs a time before a booking can be confirmed', async () => {
    const id = (await request('No Time Yet')).body.data.id;
    const r = await put(id, { status: 'confirmed' });
    expect(r.status).toBe(409);
    expect(r.body.message).toMatch(/time/i);
    expect((await put(id, { status: 'confirmed', preferredTime: '08:00' })).status).toBe(200);
  });

  it('blocks a second confirmed appointment closer than 3 hours, and names the clash', async () => {
    const date = inDays(45);
    const a = (await request('First Bride', { eventDate: date, preferredTime: '12:00' })).body.data.id;
    const b = (await request('Second Bride', { eventDate: date, preferredTime: '13:30' })).body.data.id;
    const c = (await request('Third Bride', { eventDate: date, preferredTime: '15:00' })).body.data.id;
    expect((await put(a, { status: 'confirmed' })).status).toBe(200);

    const clash = await put(b, { status: 'confirmed' });
    expect(clash.status).toBe(409);
    expect(clash.body.message).toContain('First Bride');
    expect((await api().get(`/api/admin/appointments/${b}`).set(admin.auth)).body.data.status).toBe('pending'); // unchanged

    expect((await put(c, { status: 'confirmed' })).status).toBe(200); // exactly 3 h later is fine
  });

  it('pending requests never conflict, and other days are free', async () => {
    const date = inDays(50);
    await request('Pending One', { eventDate: date, preferredTime: '11:00' });
    const two = (await request('Pending Two', { eventDate: date, preferredTime: '11:00' })).body.data.id;
    expect((await put(two, { status: 'confirmed' })).status).toBe(200);
    const other = (await request('Other Day', { eventDate: inDays(51), preferredTime: '11:00' })).body.data.id;
    expect((await put(other, { status: 'confirmed' })).status).toBe(200);
  });

  it('rescheduling a confirmed booking into a taken slot is blocked, a free slot is allowed', async () => {
    const date = inDays(60);
    const a = (await request('Slot A', { eventDate: date, preferredTime: '09:00' })).body.data.id;
    const b = (await request('Slot B', { eventDate: date, preferredTime: '15:00' })).body.data.id;
    await put(a, { status: 'confirmed' });
    await put(b, { status: 'confirmed' });
    expect((await put(b, { preferredTime: '10:00' })).status).toBe(409);
    expect((await put(b, { preferredTime: '12:00' })).status).toBe(200);
    expect((await put(b, { eventDate: inDays(61) })).status).toBe(200);
  });

  it('cancelled or completed bookings free the slot, and re-confirming is checked again', async () => {
    const date = inDays(70);
    const a = (await request('Cancel Me', { eventDate: date, preferredTime: '10:00' })).body.data.id;
    const b = (await request('Take Over', { eventDate: date, preferredTime: '10:00' })).body.data.id;
    await put(a, { status: 'confirmed' });
    expect((await put(b, { status: 'confirmed' })).status).toBe(409);
    await put(a, { status: 'cancelled' });
    expect((await put(b, { status: 'confirmed' })).status).toBe(200);
    expect((await put(a, { status: 'confirmed' })).status).toBe(409); // slot is taken again
  });

  it('only staff can change a booking', async () => {
    const id = (await request('Auth Check', { preferredTime: '17:00' })).body.data.id;
    expect((await api().put(`/api/admin/appointments/${id}`).send({ status: 'confirmed' })).status).toBe(401);
  });
});
