import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

/** Creates or updates the admin from ADMIN_EMAIL / ADMIN_PASSWORD in backend/.env. Usage: npm run seed:admin */
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 10) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 characters) in backend/.env first.');
  process.exit(1);
}
await mongoose.connect(env.MONGODB_URI);
const passwordHash = await bcrypt.hash(password, 12);
await User.findOneAndUpdate({ email }, { email, passwordHash, role: 'admin' }, { upsert: true });
console.log(`Admin account ready for ${email}`);
await mongoose.disconnect();
