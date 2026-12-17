import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { authUser } from '../middleware/auth.js';

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
// Compared against when the account does not exist, so response time doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

export const signToken = (user: { id: string; role: string; tokenVersion: number }) =>
  jwt.sign({ sub: user.id, role: user.role, v: user.tokenVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as { email: string; password: string };
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +failedLogins +lockUntil');
  if (user?.lockUntil && user.lockUntil > new Date()) {
    throw new AppError(423, 'Account temporarily locked after too many failed attempts. Try again in 15 minutes.');
  }
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active) {
    if (user) {
      user.failedLogins = (user.failedLogins ?? 0) + 1;
      if (user.failedLogins >= MAX_FAILS) {
        user.lockUntil = new Date(Date.now() + LOCK_MS);
        user.failedLogins = 0;
      }
      await user.save();
    }
    throw new AppError(401, 'Invalid email or password');
  }
  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ success: true, data: { token: signToken(user), user } });
}

export async function me(req: Request, res: Response) {
  const user = await User.findById(authUser(req).id);
  res.json({ success: true, data: user });
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
  const user = await User.findById(authUser(req).id).select('+passwordHash');
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) throw new AppError(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.tokenVersion += 1; // signs out every other session
  await user.save();
  res.json({ success: true, data: { token: signToken(user) } });
}

// ---------- Admin: manage users ----------
export async function listUsers(_req: Request, res: Response) {
  res.json({ success: true, data: await User.find().sort({ createdAt: 1 }) });
}

export async function createUser(req: Request, res: Response) {
  const { password, ...rest } = req.body as { password: string; email: string; name: string; role: 'admin' | 'editor' };
  const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ success: true, data: user });
}

async function otherActiveAdmins(excludeId: string) {
  return User.countDocuments({ role: 'admin', active: true, _id: { $ne: excludeId } });
}

export async function updateUser(req: Request, res: Response) {
  const id = String(req.params.id);
  const { password, ...rest } = req.body as { password?: string; role?: string; active?: boolean; name?: string };
  const target = await User.findById(id);
  if (!target) throw new AppError(404, 'User not found');
  const losesAdmin = target.role === 'admin' && (rest.role === 'editor' || rest.active === false);
  if (losesAdmin && !(await otherActiveAdmins(id))) throw new AppError(409, 'There must always be at least one active admin');
  if (id === authUser(req).id && rest.active === false) throw new AppError(409, 'You cannot deactivate your own account');
  Object.assign(target, rest);
  if (password) target.passwordHash = await bcrypt.hash(password, 12);
  if (password || rest.active === false || (rest.role && rest.role !== target.role)) target.tokenVersion += 1;
  await target.save();
  res.json({ success: true, data: target });
}

export async function deleteUser(req: Request, res: Response) {
  const id = String(req.params.id);
  if (id === authUser(req).id) throw new AppError(409, 'You cannot delete your own account');
  const target = await User.findById(id);
  if (!target) throw new AppError(404, 'User not found');
  if (target.role === 'admin' && !(await otherActiveAdmins(id))) throw new AppError(409, 'There must always be at least one active admin');
  await target.deleteOne();
  res.json({ success: true, data: { id } });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await User.findById(authUser(req).id);
  if (!user) throw new AppError(404, 'User not found');
  const { name, email } = req.body as { name?: string; email?: string };
  if (name !== undefined) user.name = name;
  if (email !== undefined && email.toLowerCase() !== user.email) {
    if (await User.exists({ email: email.toLowerCase(), _id: { $ne: user.id } })) throw new AppError(409, 'That email is already used by another account');
    user.email = email.toLowerCase();
  }
  await user.save();
  res.json({ success: true, data: user });
}
