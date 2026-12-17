import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type Role } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}
export const authUser = (req: Request) => (req as Request & { user?: AuthUser }).user as AuthUser;

/** Verifies the Bearer token AND checks the account still exists, is active and the token was not revoked. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new AppError(401, 'Authentication required');
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(header.slice(7), env.JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    } catch {
      throw new AppError(401, 'Invalid or expired token');
    }
    const user = await User.findById(payload.sub);
    if (!user || !user.active || user.tokenVersion !== payload.v) throw new AppError(401, 'Session is no longer valid');
    (req as Request & { user?: AuthUser }).user = { id: user.id, email: user.email, role: user.role as Role };
    next();
  } catch (err) {
    next(err);
  }
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    const u = (req as Request & { user?: AuthUser }).user;
    if (!u) return next(new AppError(401, 'Authentication required'));
    if (!roles.includes(u.role)) return next(new AppError(403, 'You do not have permission to do that'));
    next();
  };
