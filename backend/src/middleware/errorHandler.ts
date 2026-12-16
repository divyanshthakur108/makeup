import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl.split('?')[0]}`));
};

// Express recognises error handlers by their four-argument signature, so `_next` must stay.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const fail = (status: number, message: string, details?: unknown) =>
    void res.status(status).json({ success: false, message, ...(details ? { details } : {}) });

  if (err instanceof ZodError) {
    return fail(400, 'Validation failed', err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  }
  if (err instanceof AppError) return fail(err.statusCode, err.message, err.details);
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? fail(413, `File is too large (max ${env.MAX_UPLOAD_MB} MB)`)
      : fail(400, 'Upload failed: send exactly one image in the "image" field');
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return fail(400, 'Validation failed', Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })));
  }
  if (err instanceof mongoose.Error.CastError) return fail(400, `Invalid ${err.path}`);
  if (err?.code === 11000) return fail(409, 'That value already exists', err.keyValue);
  if (err?.type === 'entity.parse.failed') return fail(400, 'Malformed JSON body');
  if (err?.type === 'entity.too.large') return fail(413, 'Request body too large');

  console.error(err);
  fail(500, env.NODE_ENV === 'production' ? 'Internal server error' : String(err?.message ?? err));
};
