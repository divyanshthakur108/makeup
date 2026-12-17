import type { Request, Response } from 'express';
import type { Model, PopulateOptions, QueryFilter } from 'mongoose';
type FilterQuery<T> = QueryFilter<T>;
import { AppError } from '../utils/AppError.js';
import { escapeRegex, pageMeta } from '../utils/helpers.js';
import { q } from '../middleware/validate.js';

interface ListQuery {
  page: number;
  limit: number;
  q?: string;
  [k: string]: unknown;
}

interface CrudOptions {
  model: Model<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  label: string;
  searchFields?: string[];
  sort?: Record<string, 1 | -1>;
  populate?: PopulateOptions[];
  /** Extra Mongo filters derived from the validated query (status, published, ...). */
  filter?: (query: ListQuery) => Promise<FilterQuery<unknown>> | FilterQuery<unknown>;
  /** Normalise + check references before create/update (e.g. slug generation, category exists). */
  prepare?: (data: Record<string, unknown>, existingId?: string) => Promise<Record<string, unknown>>;
  /** Throw to block deletion (e.g. category still in use). */
  beforeDelete?: (id: string) => Promise<void>;
}

/** Standard admin list / get / create / update / delete for one collection. */
export function crud(o: CrudOptions) {
  const find = (filter: FilterQuery<unknown>) => {
    let cursor = o.model.find(filter);
    for (const p of o.populate ?? []) cursor = cursor.populate(p);
    return cursor;
  };

  return {
    async list(_req: Request, res: Response) {
      const query = q<ListQuery>(res);
      const filter: FilterQuery<unknown> = { ...(o.filter ? await o.filter(query) : {}) };
      if (query.q && o.searchFields?.length) {
        const rx = new RegExp(escapeRegex(query.q), 'i');
        filter.$or = o.searchFields.map((f) => ({ [f]: rx }));
      }
      const [items, total] = await Promise.all([
        find(filter)
          .sort(o.sort ?? { createdAt: -1 })
          .skip((query.page - 1) * query.limit)
          .limit(query.limit),
        o.model.countDocuments(filter),
      ]);
      res.json({ success: true, data: items, meta: pageMeta(query.page, query.limit, total) });
    },

    async get(req: Request, res: Response) {
      const doc = await find({ _id: req.params.id });
      if (!doc[0]) throw new AppError(404, `${o.label} not found`);
      res.json({ success: true, data: doc[0] });
    },

    async create(req: Request, res: Response) {
      const data = o.prepare ? await o.prepare({ ...req.body }) : req.body;
      const doc = await o.model.create(data);
      res.status(201).json({ success: true, data: doc });
    },

    async update(req: Request, res: Response) {
      const id = String(req.params.id);
      const data = o.prepare ? await o.prepare({ ...req.body }, id) : req.body;
      const doc = await o.model.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });
      if (!doc) throw new AppError(404, `${o.label} not found`);
      res.json({ success: true, data: doc });
    },

    async remove(req: Request, res: Response) {
      const id = String(req.params.id);
      if (o.beforeDelete) await o.beforeDelete(id);
      const doc = await o.model.findByIdAndDelete(id);
      if (!doc) throw new AppError(404, `${o.label} not found`);
      res.json({ success: true, data: { id } });
    },
  };
}
