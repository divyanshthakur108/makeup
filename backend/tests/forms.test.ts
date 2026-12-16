import { beforeAll, describe, expect, it } from 'vitest';
import { api, loginAs, useDb } from './helpers.js';

useDb();
let editor: Awaited<ReturnType<typeof loginAs>>;
const future = () => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

beforeAll(async () => {
  editor = await loginAs('editor');
  await api().post('/api/admin/services').set(editor.auth).send({ title: 'Bridal Makeup', slug: 'bridal' });
});

describe('appointment requests', () => {
  const valid = () => ({ name: 'Priya Sharma', phone: '+91 98765 43210', service: 'bridal', eventDate: future(), location: 'Jalandhar', message: 'Wedding day look' });

  it('accepts a valid request from anyone', async () => {
    const res = await api().post('/api/appointments').send(valid());
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
  });

  it('accepts "other" and rejects unknown / unpublished services', async () => {
    expect((await api().post('/api/appointments').send({ ...valid(), service: 'other' })).status).toBe(201);
    const bad = await api().post('/api/appointments').send({ ...valid(), service: 'no-such-service' });
    expect(bad.status).toBe(400);
    expect(bad.body.details[0].path).toBe('service');
  });

  it('validates name, phone and date', async () => {
    const res = await api().post('/api/appointments').send({ name: 'P', phone: 'abc', service: 'bridal', eventDate: '2001-01-01' });
    expect(res.status).toBe(400);
    const paths = res.body.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['name', 'phone', 'eventDate']));
  });

  it('ignores unknown fields, so status cannot be set by the public', async () => {
    const res = await api().post('/api/appointments').send({ ...valid(), status: 'confirmed', adminNotes: 'hacked' });
    expect(res.status).toBe(201);
    const list = await api().get('/api/admin/appointments?q=Priya').set(editor.auth);
    for (const a of list.body.data) {
      expect(a.status).toBe('pending');
      expect(a.adminNotes).toBe('');
    }
  });

  it('admin can filter, update status/notes and delete; the public cannot read', async () => {
    expect((await api().get('/api/admin/appointments')).status).toBe(401);
    const created = (await api().post('/api/appointments').send({ ...valid(), name: 'Status Test' })).body.data;
    const upd = await api().put(`/api/admin/appointments/${created.id}`).set(editor.auth).send({ status: 'confirmed', preferredTime: '10:00', adminNotes: 'Advance paid' });
    expect(upd.body.data).toMatchObject({ status: 'confirmed', adminNotes: 'Advance paid' });
    expect((await api().put(`/api/admin/appointments/${created.id}`).set(editor.auth).send({ status: 'bogus' })).status).toBe(400);
    const confirmed = await api().get('/api/admin/appointments?status=confirmed').set(editor.auth);
    expect(confirmed.body.data.every((a: { status: string }) => a.status === 'confirmed')).toBe(true);
    expect((await api().delete(`/api/admin/appointments/${created.id}`).set(editor.auth)).status).toBe(200);
  });
});

describe('contact inquiries', () => {
  it('accepts a message with an email or phone', async () => {
    expect((await api().post('/api/inquiries').send({ name: 'Anita', email: 'anita@example.test', message: 'Do you travel for weddings?' })).status).toBe(201);
    expect((await api().post('/api/inquiries').send({ name: 'Anita', phone: '9876543210', message: 'Call me please' })).status).toBe(201);
  });

  it('requires a way to reply and a real message', async () => {
    expect((await api().post('/api/inquiries').send({ name: 'Anita', message: 'No contact details here' })).status).toBe(400);
    expect((await api().post('/api/inquiries').send({ name: 'Anita', email: 'bad', message: 'Hello there' })).status).toBe(400);
    expect((await api().post('/api/inquiries').send({ name: 'Anita', email: 'a@example.test', message: 'x' })).status).toBe(400);
  });

  it('is manageable by admins', async () => {
    const list = await api().get('/api/admin/inquiries?status=new').set(editor.auth);
    expect(list.body.meta.total).toBeGreaterThanOrEqual(2);
    const id = list.body.data[0]._id;
    expect((await api().put(`/api/admin/inquiries/${id}`).set(editor.auth).send({ status: 'replied' })).body.data.status).toBe('replied');
    expect((await api().delete(`/api/admin/inquiries/${id}`).set(editor.auth)).status).toBe(200);
  });
});
