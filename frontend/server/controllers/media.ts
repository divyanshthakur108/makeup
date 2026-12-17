import type { Request, Response } from 'express';
import { Media, PortfolioItem, Service, SiteImage } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, pageMeta } from '../utils/helpers.js';
import { q } from '../middleware/validate.js';
import { authUser } from '../middleware/auth.js';
import { safeDisplayName, storeImage } from '../services/media.js';
import { getStorage } from '../storage/index.js';

const keyOf = (url: string) => url.split('/').pop() ?? '';

// ---------- Media library ----------
export async function uploadMedia(req: Request, res: Response) {
  if (!req.file) throw new AppError(400, 'Choose an image file to upload');
  const stored = await storeImage(req.file.buffer);
  const alt = typeof req.body?.alt === 'string' ? req.body.alt.trim().slice(0, 200) : '';
  try {
    const doc = await Media.create({
      ...stored,
      originalName: safeDisplayName(req.file.originalname),
      alt,
      uploadedBy: authUser(req).id,
    });
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    await getStorage().remove(stored.key).catch(() => undefined); // don't leave an orphan file behind
    throw err;
  }
}

export async function listMedia(_req: Request, res: Response) {
  const query = q<{ page: number; limit: number; q?: string }>(res);
  const filter = query.q ? { originalName: new RegExp(escapeRegex(query.q), 'i') } : {};
  const [data, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip((query.page - 1) * query.limit).limit(query.limit),
    Media.countDocuments(filter),
  ]);
  res.json({ success: true, data, meta: pageMeta(query.page, query.limit, total) });
}

export async function deleteMedia(req: Request, res: Response) {
  const id = String(req.params.id);
  const media = await Media.findById(id);
  if (!media) throw new AppError(404, 'Media not found');
  const [s, p] = await Promise.all([Service.countDocuments({ media: id }), PortfolioItem.countDocuments({ media: id })]);
  if (s + p) throw new AppError(409, `This image is used by ${s} service(s) and ${p} portfolio item(s). Replace it there first.`);
  await getStorage().remove(media.key);
  await media.deleteOne();
  res.json({ success: true, data: { id } });
}

// ---------- Built-in demo image slots (replace / restore) ----------
export async function listSlotOverrides(_req: Request, res: Response) {
  const rows = await SiteImage.find().lean();
  res.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30').json({
    success: true,
    data: Object.fromEntries(rows.map((r) => [r.slot, { url: r.url, alt: r.alt || undefined }])),
  });
}

export async function replaceSlot(req: Request, res: Response) {
  const slot = String(req.params.slot);
  if (!req.file) throw new AppError(400, 'Choose an image file to upload');
  const stored = await storeImage(req.file.buffer, { prefix: slot });
  const alt = typeof req.body?.alt === 'string' ? req.body.alt.trim().slice(0, 200) : undefined;
  const prev = await SiteImage.findOne({ slot });
  const doc = await SiteImage.findOneAndUpdate({ slot }, { key: stored.key, url: stored.url, ...(alt !== undefined ? { alt } : {}) }, { upsert: true, returnDocument: 'after' });
  if (prev) await getStorage().remove(prev.key || keyOf(prev.url)).catch(() => undefined);
  res.status(201).json({ success: true, data: { slot, url: doc.url, alt: doc.alt } });
}

export async function resetSlot(req: Request, res: Response) {
  const slot = String(req.params.slot);
  const prev = await SiteImage.findOneAndDelete({ slot });
  if (prev) await getStorage().remove(prev.key || keyOf(prev.url)).catch(() => undefined);
  res.json({ success: true, data: { slot } });
}

export async function updateMedia(req: Request, res: Response) {
  const doc = await Media.findByIdAndUpdate(String(req.params.id), { alt: req.body.alt }, { returnDocument: 'after', runValidators: true });
  if (!doc) throw new AppError(404, 'Media not found');
  res.json({ success: true, data: doc });
}
