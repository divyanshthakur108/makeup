import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeAll } from 'vitest';
import { app } from '../server/app.js';
import { connectDB } from '../server/config/db.js';
import * as M from '../server/models/index.js';

export const api = () => request(app);
export const PASSWORD = 'Sup3rSecret-test';

export function useDb() {
  beforeAll(async () => {
    if (mongoose.connection.readyState !== 1) await connectDB();
    await Promise.all(Object.values(mongoose.connection.models).map((m) => m.deleteMany({})));
    await Promise.all(Object.values(mongoose.connection.models).map((m) => m.syncIndexes()));
  });
  afterAll(async () => {
    await mongoose.disconnect();
  });
}

export async function makeUser(role: 'admin' | 'editor', email = `${role}-${Math.random().toString(36).slice(2, 8)}@example.test`) {
  const user = await M.User.create({ email, name: role, role, passwordHash: await bcrypt.hash(PASSWORD, 4) });
  return user;
}

export async function loginAs(role: 'admin' | 'editor') {
  const user = await makeUser(role);
  const res = await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  return { user, token: res.body.data.token as string, auth: { Authorization: `Bearer ${res.body.data.token}` } };
}

export const png = (w = 400, h = 500) =>
  sharp({ create: { width: w, height: h, channels: 3, background: { r: 198, g: 161, b: 91 } } }).png().toBuffer();
