import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const makeLimiter = (limit: number, message = 'Too many requests, please try again later.', windowMs = 15 * 60 * 1000) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ success: false, message });
    },
  });

export const apiLimiter = makeLimiter(env.API_RATE_LIMIT);
export const authLimiter = makeLimiter(env.AUTH_RATE_LIMIT, 'Too many sign-in attempts. Please wait 15 minutes.');
export const formLimiter = makeLimiter(env.FORM_RATE_LIMIT, 'Too many submissions. Please try again later or call us directly.');

const hasOperatorKeys = (v: unknown, depth = 0): boolean => {
  if (depth > 6 || v === null || typeof v !== 'object') return false;
  return Object.entries(v as Record<string, unknown>).some(
    ([k, val]) => k.includes('$') || k.includes('.') || hasOperatorKeys(val, depth + 1),
  );
};

/** Blocks NoSQL-operator injection ({"$gt": ""}, "a.b" keys) in JSON bodies and query strings. */
export const rejectOperatorKeys: RequestHandler = (req, _res, next) => {
  if (hasOperatorKeys(req.body) || hasOperatorKeys(req.query)) {
    return next(new AppError(400, 'Request contains disallowed characters in field names'));
  }
  next();
};
