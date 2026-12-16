import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp|avif)$/.test(file.mimetype) ? cb(null, true) : cb(new AppError(400, 'Use a JPG, PNG, WebP or AVIF image')),
}).single('image');
