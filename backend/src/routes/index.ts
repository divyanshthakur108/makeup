import { Router } from 'express';
import { dbState } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { bookingSchema, loginSchema } from '../schemas/index.js';
import { login, me } from '../controllers/auth.controller.js';
import { uploadImage } from '../middleware/upload.js';
import { listImages, replaceImage, resetImage } from '../controllers/image.controller.js';
import { createBooking, listBookings } from '../controllers/booking.controller.js';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: { status: 'ok', service: 'monia-api', database: dbState(), time: new Date().toISOString() },
  });
});

router.post('/auth/login', validateBody(loginSchema), asyncHandler(login));
router.get('/auth/me', requireAuth, me);

router.post('/bookings', validateBody(bookingSchema), asyncHandler(createBooking));
router.get('/bookings', requireAuth, asyncHandler(listBookings));

router.get('/images', asyncHandler(listImages));
router.put('/images/:slot', requireAuth, uploadImage, asyncHandler(replaceImage));
router.delete('/images/:slot', requireAuth, asyncHandler(resetImage));
