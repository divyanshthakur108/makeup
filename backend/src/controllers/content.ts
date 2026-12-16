import type { Request, Response } from 'express';
import { Appointment, GalleryCategory, Inquiry, Media, PortfolioItem, Service, Setting, Testimonial } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify, pageMeta } from '../utils/helpers.js';
import { q } from '../middleware/validate.js';
import { crud } from './crud.js';

const MEDIA_POPULATE = { path: 'media', select: 'url alt width height' };

/** Fails with 400 if a referenced media file does not exist. */
async function checkMedia(data: Record<string, unknown>) {
  if (data.media) {
    if (!(await Media.exists({ _id: data.media }))) throw new AppError(400, 'Selected image does not exist in the media library');
  }
}

async function uniqueSlug(model: { exists: (f: Record<string, unknown>) => unknown }, base: string, selfId?: string) {
  let slug = base || 'item';
  for (let i = 2; await (model.exists({ slug, ...(selfId ? { _id: { $ne: selfId } } : {}) }) as Promise<unknown>); i++) slug = `${base}-${i}`;
  return slug;
}

// ---------- Admin CRUD ----------
export const services = crud({
  model: Service,
  label: 'Service',
  searchFields: ['title', 'short', 'slug'],
  sort: { order: 1, createdAt: 1 },
  populate: [MEDIA_POPULATE],
  filter: (f) => ({ ...(f.published !== undefined ? { published: f.published } : {}), ...(f.featured !== undefined ? { featured: f.featured } : {}) }),
  async prepare(data, id) {
    await checkMedia(data);
    if ('slug' in data && !data.slug) delete data.slug;
    if (!id && !data.slug) data.slug = await uniqueSlug(Service, slugify(String(data.title)));
    return data;
  },
});

export const categories = crud({
  model: GalleryCategory,
  label: 'Category',
  searchFields: ['name'],
  sort: { order: 1, name: 1 },
  async prepare(data, id) {
    if ('slug' in data && !data.slug) delete data.slug;
    if (!id && !data.slug) data.slug = await uniqueSlug(GalleryCategory, slugify(String(data.name)));
    return data;
  },
  async beforeDelete(id) {
    const used = await PortfolioItem.countDocuments({ category: id });
    if (used) throw new AppError(409, `This category still has ${used} portfolio image(s). Move or delete them first.`);
  },
});

export const portfolio = crud({
  model: PortfolioItem,
  label: 'Portfolio image',
  searchFields: ['title', 'alt'],
  sort: { order: 1, createdAt: -1 },
  populate: [{ path: 'category', select: 'name slug' }, MEDIA_POPULATE],
  async filter(f) {
    const out: Record<string, unknown> = {};
    if (f.published !== undefined) out.published = f.published;
    if (f.featured !== undefined) out.featured = f.featured;
    if (f.category) {
      const v = String(f.category);
      const cat = /^[a-f\d]{24}$/i.test(v) ? { _id: v } : { slug: v };
      out.category = (await GalleryCategory.findOne(cat))?._id ?? null;
    }
    return out;
  },
  async prepare(data) {
    if (data.category && !(await GalleryCategory.exists({ _id: data.category }))) throw new AppError(400, 'Category does not exist');
    await checkMedia(data);
    return data;
  },
});

export const testimonials = crud({
  model: Testimonial,
  label: 'Testimonial',
  searchFields: ['name', 'quote', 'occasion'],
  sort: { order: 1, createdAt: -1 },
  filter: (f) => (f.published !== undefined ? { published: f.published } : {}),
});

/** A confirmed appointment blocks this many minutes (makeup + travel); two confirmed bookings may not overlap. */
export const APPOINTMENT_BLOCK_MINUTES = 180;
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/**
 * Rejects a change that would leave two confirmed appointments on the same day closer
 * than APPOINTMENT_BLOCK_MINUTES. A booking needs a time before it can be confirmed.
 */
async function assertNoConflict(data: Record<string, unknown>, id?: string) {
  const current = id ? await Appointment.findById(id) : null;
  if (id && !current) throw new AppError(404, 'Appointment not found');
  const status = (data.status ?? current?.status) as string | undefined;
  if (status !== 'confirmed') return;
  const date = (data.eventDate ?? current?.eventDate) as Date | undefined;
  const time = (data.preferredTime !== undefined ? data.preferredTime : current?.preferredTime) as string | undefined;
  if (!date) return;
  if (!time) throw new AppError(409, 'Set the appointment time before confirming', [{ path: 'preferredTime', message: 'A time is needed to check for clashes' }]);
  const day = new Date(date);
  day.setUTCHours(0, 0, 0, 0);
  const next = new Date(day.getTime() + 86400000);
  const others = await Appointment.find({ status: 'confirmed', eventDate: { $gte: day, $lt: next }, ...(id ? { _id: { $ne: id } } : {}) });
  const clash = others.find((o) => o.preferredTime && Math.abs(toMinutes(o.preferredTime) - toMinutes(time)) < APPOINTMENT_BLOCK_MINUTES);
  if (clash) {
    throw new AppError(409, `This clashes with a confirmed appointment for ${clash.name} at ${clash.preferredTime}. Appointments need at least ${APPOINTMENT_BLOCK_MINUTES / 60} hours between them.`, [
      { path: 'preferredTime', message: `Clashes with ${clash.name} at ${clash.preferredTime}` },
    ]);
  }
}

export const appointments = crud({
  model: Appointment,
  label: 'Appointment',
  prepare: async (data, id) => {
    await assertNoConflict(data, id);
    return data;
  },
  searchFields: ['name', 'phone', 'email', 'service', 'location'],
  sort: { createdAt: -1 },
  filter: (f) => {
    const out: Record<string, unknown> = {};
    if (f.status) out.status = f.status;
    if (f.from || f.to) {
      out.eventDate = {
        ...(f.from ? { $gte: new Date(`${f.from}T00:00:00.000Z`) } : {}),
        ...(f.to ? { $lte: new Date(`${f.to}T23:59:59.999Z`) } : {}),
      };
    }
    return out;
  },
});

export const inquiries = crud({
  model: Inquiry,
  label: 'Inquiry',
  searchFields: ['name', 'email', 'phone', 'message'],
  sort: { createdAt: -1 },
  filter: (f) => (f.status ? { status: f.status } : {}),
});

// ---------- Public reads (published only) ----------
export async function publicServices(_req: Request, res: Response) {
  const data = await Service.find({ published: true }).sort({ order: 1, createdAt: 1 }).populate(MEDIA_POPULATE);
  res.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30').json({ success: true, data });
}

export async function publicCategories(_req: Request, res: Response) {
  // Only categories that actually contain published images.
  const used = await PortfolioItem.distinct('category', { published: true });
  const data = await GalleryCategory.find({ _id: { $in: used } }).sort({ order: 1, name: 1 });
  res.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30').json({ success: true, data });
}

export async function publicPortfolio(_req: Request, res: Response) {
  const query = q<{ page: number; limit: number; category?: string; featured?: boolean }>(res);
  const filter: Record<string, unknown> = { published: true };
  if (query.featured !== undefined) filter.featured = query.featured;
  if (query.category) filter.category = (await GalleryCategory.findOne({ slug: query.category }))?._id ?? null;
  const [data, total] = await Promise.all([
    PortfolioItem.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate([{ path: 'category', select: 'name slug' }, MEDIA_POPULATE]),
    PortfolioItem.countDocuments(filter),
  ]);
  res.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30').json({ success: true, data, meta: pageMeta(query.page, query.limit, total) });
}

export async function publicTestimonials(_req: Request, res: Response) {
  const data = await Testimonial.find({ published: true }).sort({ order: 1, createdAt: -1 }).select('name occasion quote rating');
  res.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30').json({ success: true, data });
}

// ---------- Settings (single document) ----------
const getSettings = async () => (await Setting.findOne({ key: 'site' })) ?? (await Setting.create({ key: 'site' }));

export async function publicSettings(_req: Request, res: Response) {
  res.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30').json({ success: true, data: await getSettings() });
}

export async function updateSettings(req: Request, res: Response) {
  await getSettings();
  const doc = await Setting.findOneAndUpdate({ key: 'site' }, req.body, { returnDocument: 'after', runValidators: true });
  res.json({ success: true, data: doc });
}

// ---------- Public forms ----------
export async function createAppointment(req: Request, res: Response) {
  const { service } = req.body as { service: string };
  if (service !== 'other' && !(await Service.exists({ slug: service, published: true }))) {
    throw new AppError(400, 'Validation failed', [{ path: 'service', message: 'Choose one of the listed services' }]);
  }
  const doc = await Appointment.create(req.body);
  res.status(201).json({ success: true, data: { id: doc.id, status: doc.status }, message: 'Request received' });
}

export async function createInquiry(req: Request, res: Response) {
  const doc = await Inquiry.create(req.body);
  res.status(201).json({ success: true, data: { id: doc.id }, message: 'Message received' });
}

// ---------- Dashboard overview ----------
export async function stats(_req: Request, res: Response) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const [byStatus, upcoming, newInquiries, recentInquiries, services, portfolioCount, testimonialsPending, mediaCount] = await Promise.all([
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Appointment.find({ eventDate: { $gte: today }, status: { $in: ['pending', 'confirmed'] } }).sort({ eventDate: 1 }).limit(6),
    Inquiry.countDocuments({ status: 'new' }),
    Inquiry.find().sort({ createdAt: -1 }).limit(4),
    Service.countDocuments({ published: true }),
    PortfolioItem.countDocuments({ published: true }),
    Testimonial.countDocuments({ published: false }),
    Media.countDocuments(),
  ]);
  const counts = Object.fromEntries(byStatus.map((s: { _id: string; count: number }) => [s._id, s.count]));
  res.json({
    success: true,
    data: {
      appointments: { pending: 0, confirmed: 0, completed: 0, cancelled: 0, ...counts },
      upcoming,
      inquiries: { new: newInquiries, recent: recentInquiries },
      content: { services, portfolio: portfolioCount, testimonialsAwaitingApproval: testimonialsPending, media: mediaCount },
    },
  });
}

/** All appointments whose event date falls in a month (YYYY-MM), for the booking calendar. */
export async function calendar(_req: Request, res: Response) {
  const { month } = q<{ month: string }>(res);
  const [y, m] = month.split('-').map(Number) as [number, number];
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  const data = await Appointment.find({ eventDate: { $gte: start, $lt: end } }).sort({ eventDate: 1, createdAt: 1 }).limit(500);
  res.json({ success: true, data });
}
