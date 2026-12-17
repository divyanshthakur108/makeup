import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { makeLimiter } from '../server/middleware/security.js';
import { api, useDb } from './helpers.js';

useDb();

describe('HTTP security', () => {
  it('sends hardened headers and hides the framework', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.body.data.database).toBe('connected');
  });

  it('CORS allows only the configured origin', async () => {
    const ok = await api().get('/api/health').set('Origin', 'http://localhost:5180');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5180');
    const evil = await api().get('/api/health').set('Origin', 'https://evil.example');
    expect(evil.headers['access-control-allow-origin']).toBeUndefined();
    const pre = await api().options('/api/appointments').set('Origin', 'http://localhost:5180').set('Access-Control-Request-Method', 'POST');
    expect(pre.status).toBe(204);
  });

  it('returns uniform JSON errors: 404, malformed JSON, oversized body, operator injection', async () => {
    const nf = await api().get('/api/nope');
    expect(nf.status).toBe(404);
    expect(nf.body).toMatchObject({ success: false });
    const bad = await api().post('/api/inquiries').set('Content-Type', 'application/json').send('{"name": ');
    expect(bad.status).toBe(400);
    expect(bad.body.message).toBe('Malformed JSON body');
    const huge = await api().post('/api/inquiries').send({ name: 'x', message: 'y'.repeat(60_000) });
    expect(huge.status).toBe(413);
    const inj = await api().post('/api/inquiries').send({ name: 'Anita', email: 'a@example.test', message: { $gt: '' } });
    expect(inj.status).toBe(400);
    expect((await api().get('/api/portfolio?category[$ne]=x')).status).toBe(400);
    expect((await api().get('/api/portfolio?page=abc')).status).toBe(400);
  });

  it('does not expose stack traces or internals in errors', async () => {
    const res = await api().get('/api/admin/services/not-an-id');
    expect(JSON.stringify(res.body)).not.toMatch(/node_modules|at \w+ \(/);
  });

  it('serves no directory listing or dotfiles from /uploads', async () => {
    expect((await api().get('/uploads/')).status).toBe(404);
    expect((await api().get('/uploads/.gitkeep')).status).toBe(404);
    expect((await api().get('/uploads/..%2f..%2fpackage.json')).status).toBe(404);
  });
});

describe('rate limiting', () => {
  it('returns 429 with a JSON message once the limit is exceeded', async () => {
    const mini = express();
    mini.use(makeLimiter(3, 'Slow down'));
    mini.get('/', (_req, res) => void res.json({ ok: true }));
    for (let i = 0; i < 3; i++) expect((await request(mini).get('/')).status).toBe(200);
    const blocked = await request(mini).get('/');
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ success: false, message: 'Slow down' });
    expect(blocked.headers['ratelimit']).toBeDefined();
  });
});
