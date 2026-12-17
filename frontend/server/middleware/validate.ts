import type { Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/** Validated query lives in res.locals.query (Express 5 makes req.query read-only). */
export const validate =
  (s: Schemas): RequestHandler =>
  (req, res, next) => {
    try {
      if (s.params) req.params = s.params.parse(req.params) as Request['params'];
      if (s.body) req.body = s.body.parse(req.body ?? {});
      if (s.query) res.locals.query = s.query.parse(req.query);
      next();
    } catch (err) {
      next(err);
    }
  };

export const q = <T>(res: Response) => res.locals.query as T;
