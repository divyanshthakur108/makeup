import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/index.js';

/** Creates or updates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD in backend/.env. Usage: npm run seed:admin */
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 10) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 characters) in backend/.env first.');
  process.exit(1);
}
await mongoose.connect(env.MONGODB_URI);
const passwordHash = await bcrypt.hash(password, 12);
const user = await User.findOneAndUpdate(
  { email },
  { email, passwordHash, role: 'admin', active: true, name: process.env.ADMIN_NAME?.trim() || 'Admin', $inc: { tokenVersion: 1 } },
  { upsert: true, returnDocument: 'after' },
);
console.log(`Admin account ready for ${user.email}`);
await mongoose.disconnect();
