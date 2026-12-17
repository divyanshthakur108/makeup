import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const ALLOWED = /^image\/(jpeg|png|webp|avif)$/;

/** Memory storage: nothing touches the disk until it has been decoded and re-encoded by sharp. */
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5, fieldSize: 2000 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.test(file.mimetype) ? cb(null, true) : cb(new AppError(415, 'Use a JPG, PNG, WebP or AVIF image')),
}).single('image');
