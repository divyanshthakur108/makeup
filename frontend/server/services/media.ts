import { randomUUID } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { getStorage } from '../storage/index.js';
import { AppError } from '../utils/AppError.js';

const FORMATS = new Set(['jpeg', 'png', 'webp', 'avif']);

/** Display-only name: never used for storage paths. Strips directories, control chars and odd characters. */
export const safeDisplayName = (name: string) =>
  path
    .basename(String(name ?? '').replace(/\\/g, '/'))
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f<>:"|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

/**
 * Validates the real file content (magic bytes via sharp, not the client-declared type), strips metadata,
 * downsizes, re-encodes to WebP and stores it under a server-generated key.
 */
export async function storeImage(buffer: Buffer, opts: { prefix?: string } = {}) {
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>;
  try {
    meta = await sharp(buffer, { limitInputPixels: 60_000_000 }).metadata();
  } catch {
    throw new AppError(400, 'That file is not a valid image');
  }
  if (!meta.format || !FORMATS.has(meta.format) || !meta.width || !meta.height) {
    throw new AppError(415, 'Use a JPG, PNG, WebP or AVIF image');
  }
  if (meta.width < 200 || meta.height < 200) throw new AppError(400, 'Image is too small (minimum 200 × 200 pixels)');
  const { data, info } = await sharp(buffer, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize({ width: 2400, height: 3000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  const prefix = opts.prefix && /^[a-z0-9-]{1,60}$/.test(opts.prefix) ? `${opts.prefix}-` : '';
  const key = `${prefix}${randomUUID()}.webp`;
  const { url } = await getStorage().put(key, data, 'image/webp');
  return { key, url, mime: 'image/webp', size: data.length, width: info.width, height: info.height };
}
