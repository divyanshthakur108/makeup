import { beforeAll, describe, expect, it } from 'vitest';
import { PASSWORD, api, loginAs, makeUser, useDb } from './helpers.js';

useDb();

describe('authentication', () => {
  it('logs in with valid credentials and never leaks the password hash', async () => {
    const u = await makeUser('admin', 'login@example.test');
    const res = await api().post('/api/auth/login').send({ email: 'LOGIN@example.test', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect(res.body.data.user.email).toBe(u.email);
  });

  it('rejects wrong password / unknown email with the same message', async () => {
    await makeUser('admin', 'who@example.test');
    const a = await api().post('/api/auth/login').send({ email: 'who@example.test', password: 'wrong-password' });
    const b = await api().post('/api/auth/login').send({ email: 'nobody@example.test', password: 'wrong-password' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('locks an account after 5 failed attempts, even with the right password afterwards', async () => {
    await makeUser('editor', 'lock@example.test');
    for (let i = 0; i < 5; i++) await api().post('/api/auth/login').send({ email: 'lock@example.test', password: 'bad-password' });
    const res = await api().post('/api/auth/login').send({ email: 'lock@example.test', password: PASSWORD });
    expect(res.status).toBe(423);
  });

  it('validates the login body', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  it('blocks NoSQL operator injection in the login body', async () => {
    await makeUser('admin', 'inject@example.test');
    const res = await api().post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });

  it('requires a valid token on protected routes', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    const { auth, user } = await loginAs('editor');
    const me = await api().get('/api/auth/me').set(auth);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(user.email);
  });

  it('changing the password revokes old tokens and needs the current password', async () => {
    const { auth, user } = await loginAs('admin');
    const bad = await api().post('/api/auth/change-password').set(auth).send({ currentPassword: 'nope-nope-1', newPassword: 'Another-pass-123' });
    expect(bad.status).toBe(400);
    const weak = await api().post('/api/auth/change-password').set(auth).send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(weak.status).toBe(400);
    const ok = await api().post('/api/auth/change-password').set(auth).send({ currentPassword: PASSWORD, newPassword: 'Another-pass-123' });
    expect(ok.status).toBe(200);
    expect((await api().get('/api/auth/me').set(auth)).status).toBe(401); // old token revoked
    const fresh = await api().post('/api/auth/login').send({ email: user.email, password: 'Another-pass-123' });
    expect(fresh.status).toBe(200);
  });

  it('a deactivated user can no longer use an existing token', async () => {
    const admin = await loginAs('admin');
    const editor = await loginAs('editor');
    expect((await api().get('/api/admin/appointments').set(editor.auth)).status).toBe(200);
    await api().put(`/api/admin/users/${editor.user.id}`).set(admin.auth).send({ active: false });
    expect((await api().get('/api/admin/appointments').set(editor.auth)).status).toBe(401);
  });
});

describe('role-based authorization & user management', () => {
  let admin: Awaited<ReturnType<typeof loginAs>>;
  let editor: Awaited<ReturnType<typeof loginAs>>;
  beforeAll(async () => {
    admin = await loginAs('admin');
    editor = await loginAs('editor');
  });

  it('anonymous users cannot reach /admin', async () => {
    for (const path of ['/api/admin/services', '/api/admin/appointments', '/api/admin/users', '/api/admin/media']) {
      expect((await api().get(path)).status).toBe(401);
    }
  });

  it('editors can manage content but not users or settings', async () => {
    expect((await api().get('/api/admin/services').set(editor.auth)).status).toBe(200);
    expect((await api().get('/api/admin/users').set(editor.auth)).status).toBe(403);
    expect((await api().post('/api/admin/users').set(editor.auth).send({})).status).toBe(403);
    expect((await api().put('/api/admin/settings').set(editor.auth).send({ tagline: 'x' })).status).toBe(403);
  });

  it('admins can create, update and delete users', async () => {
    const created = await api().post('/api/admin/users').set(admin.auth).send({ email: 'new@example.test', name: 'New', password: 'Valid-pass-1234', role: 'editor' });
    expect(created.status).toBe(201);
    expect(created.body.data.passwordHash).toBeUndefined();
    const id = created.body.data._id;
    expect((await api().post('/api/admin/users').set(admin.auth).send({ email: 'new@example.test', password: 'Valid-pass-1234' })).status).toBe(409);
    expect((await api().post('/api/admin/users').set(admin.auth).send({ email: 'weak@example.test', password: 'short' })).status).toBe(400);
    expect((await api().put(`/api/admin/users/${id}`).set(admin.auth).send({ name: 'Renamed' })).body.data.name).toBe('Renamed');
    expect((await api().delete(`/api/admin/users/${id}`).set(admin.auth)).status).toBe(200);
  });

  it('protects the last admin and your own account', async () => {
    expect((await api().delete(`/api/admin/users/${admin.user.id}`).set(admin.auth)).status).toBe(409);
    expect((await api().put(`/api/admin/users/${admin.user.id}`).set(admin.auth).send({ active: false })).status).toBe(409);
  });
});
