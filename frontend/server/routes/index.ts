import { Router } from 'express';
import { dbState } from '../config/db.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { authLimiter, formLimiter } from '../middleware/security.js';
import { uploadImage } from '../middleware/upload.js';
import * as S from '../schemas/index.js';
import * as auth from '../controllers/auth.js';
import * as c from '../controllers/content.js';
import * as media from '../controllers/media.js';

export const router = Router();

// ================= Public =================
router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', service: 'monia-api', database: dbState(), time: new Date().toISOString() } });
});
router.get('/settings', h(c.publicSettings));
router.get('/services', h(c.publicServices));
router.get('/categories', h(c.publicCategories));
router.get('/portfolio', validate({ query: S.publicPortfolioQuery }), h(c.publicPortfolio));
router.get('/testimonials', h(c.publicTestimonials));
router.get('/images', h(media.listSlotOverrides));
router.post('/appointments', formLimiter, validate({ body: S.appointmentSchema }), h(c.createAppointment));
router.post('/inquiries', formLimiter, validate({ body: S.inquirySchema }), h(c.createInquiry));

// ================= Auth =================
router.post('/auth/login', authLimiter, validate({ body: S.loginSchema }), h(auth.login));
router.get('/auth/me', requireAuth, h(auth.me));
router.put('/auth/profile', requireAuth, validate({ body: S.profileSchema }), h(auth.updateProfile));
router.post('/auth/change-password', requireAuth, validate({ body: S.changePasswordSchema }), h(auth.changePassword));

// ================= Admin (admin + editor) =================
const admin = Router();
admin.use(requireAuth, requireRole('admin', 'editor'));

/** Mounts list/get/create/update/delete for one resource. */
function mount(path: string, ctl: ReturnType<typeof import('../controllers/crud.js').crud>, schemas: { create?: Parameters<typeof validate>[0]['body']; update?: Parameters<typeof validate>[0]['body']; list: NonNullable<Parameters<typeof validate>[0]['query']> }) {
  admin.get(path, validate({ query: schemas.list }), h(ctl.list));
  admin.get(`${path}/:id`, validate({ params: S.idParams }), h(ctl.get));
  if (schemas.create) admin.post(path, validate({ body: schemas.create }), h(ctl.create));
  if (schemas.update) admin.put(`${path}/:id`, validate({ params: S.idParams, body: schemas.update }), h(ctl.update));
  admin.delete(`${path}/:id`, validate({ params: S.idParams }), h(ctl.remove));
}

mount('/services', c.services, { create: S.serviceSchema, update: S.forUpdate(S.serviceSchema), list: S.listQuery });
mount('/categories', c.categories, { create: S.categorySchema, update: S.forUpdate(S.categorySchema), list: S.listQuery });
mount('/portfolio', c.portfolio, { create: S.portfolioSchema, update: S.forUpdate(S.portfolioSchema), list: S.portfolioListQuery });
mount('/testimonials', c.testimonials, { create: S.testimonialSchema, update: S.forUpdate(S.testimonialSchema), list: S.listQuery });
mount('/appointments', c.appointments, { update: S.appointmentUpdateSchema, list: S.appointmentListQuery });
mount('/inquiries', c.inquiries, { update: S.inquiryUpdateSchema, list: S.inquiryListQuery });

admin.get('/stats', h(c.stats));
admin.get('/calendar', validate({ query: S.calendarQuery }), h(c.calendar));
admin.get('/media', validate({ query: S.mediaListQuery }), h(media.listMedia));
admin.post('/media', uploadImage, h(media.uploadMedia));
admin.put('/media/:id', validate({ params: S.idParams, body: S.mediaUpdateSchema }), h(media.updateMedia));
admin.delete('/media/:id', validate({ params: S.idParams }), h(media.deleteMedia));

admin.put('/images/:slot', validate({ params: S.slotParams }), uploadImage, h(media.replaceSlot));
admin.delete('/images/:slot', validate({ params: S.slotParams }), h(media.resetSlot));

// ---- admin only ----
admin.put('/settings', requireRole('admin'), validate({ body: S.settingsSchema }), h(c.updateSettings));
admin.get('/users', requireRole('admin'), h(auth.listUsers));
admin.post('/users', requireRole('admin'), validate({ body: S.userCreateSchema }), h(auth.createUser));
admin.put('/users/:id', requireRole('admin'), validate({ params: S.idParams, body: S.userUpdateSchema }), h(auth.updateUser));
admin.delete('/users/:id', requireRole('admin'), validate({ params: S.idParams }), h(auth.deleteUser));

router.use('/admin', admin);
