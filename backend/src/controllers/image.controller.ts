import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { SiteImage } from '../models/SiteImage.js';
import { AppError } from '../utils/AppError.js';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const SLOT_RE = /^[a-z0-9][a-z0-9-]{1,79}$/;

/** Public: map of slot -> replacement image. */
export async function listImages(_req: Request, res: Response) {
  const rows = await SiteImage.find().lean();
  const data = Object.fromEntries(rows.map((r) => [r.slot, { url: r.url, alt: r.alt || undefined }]));
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ success: true, data });
}

/** Admin: replace a slot. Re-encodes to WebP (max 2000px wide), which also strips EXIF/metadata. */
export async function replaceImage(req: Request, res: Response) {
  const slot = String(req.params.slot ?? '');
  if (!SLOT_RE.test(slot)) throw new AppError(400, 'Invalid image slot');
  if (!req.file) throw new AppError(400, 'Choose an image file to upload');
  let out: Buffer;
  try {
    out = await sharp(req.file.buffer).rotate().resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw new AppError(400, 'That file is not a valid image');
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${slot}-${Date.now()}.webp`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), out);
  const prev = await SiteImage.findOne({ slot });
  const alt = typeof req.body?.alt === 'string' ? req.body.alt.slice(0, 200) : prev?.alt;
  const doc = await SiteImage.findOneAndUpdate({ slot }, { url: `/uploads/${name}`, alt }, { upsert: true, new: true });
  if (prev) await fs.rm(path.join(UPLOAD_DIR, path.basename(prev.url)), { force: true });
  res.status(201).json({ success: true, data: { slot, url: doc.url, alt: doc.alt } });
}

/** Admin: restore the original image for a slot. */
export async function resetImage(req: Request, res: Response) {
  const slot = String(req.params.slot ?? '');
  const prev = await SiteImage.findOneAndDelete({ slot });
  if (prev) await fs.rm(path.join(UPLOAD_DIR, path.basename(prev.url)), { force: true });
  res.json({ success: true, data: { slot } });
}
