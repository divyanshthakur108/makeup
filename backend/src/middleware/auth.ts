import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export interface AuthPayload {
  sub: string;
  role: 'admin';
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new AppError(401, 'Authentication required'));
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as AuthPayload;
    (req as typeof req & { user?: AuthPayload }).user = payload;
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
};
