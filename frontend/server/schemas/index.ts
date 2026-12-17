import { z } from 'zod';
import { APPOINTMENT_STATUSES, INQUIRY_STATUSES, ROLES } from '../models/index.js';
import { SLUG_RE, paginationSchema } from '../utils/helpers.js';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const idParams = z.object({ id: objectId });

/** Treat "" as "not provided" so optional form fields can be left blank. */
const blankToUndef = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === '' || v === null ? undefined : v), s);
const optText = (max: number) => blankToUndef(z.string().trim().max(max).optional());
const phone = z.string().trim().regex(/^\+?[\d][\d\s-]{7,17}$/, 'Enter a valid phone number');
const password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(100)
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number');

// ---------- Auth & users ----------
export const loginSchema = z.object({ email: z.email().max(120), password: z.string().min(1).max(100) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(100), newPassword: password });
export const userCreateSchema = z.object({
  email: z.email().max(120),
  name: z.string().trim().max(80).default(''),
  password,
  role: z.enum(ROLES).default('editor'),
});
export const userUpdateSchema = z
  .object({ name: z.string().trim().max(80), role: z.enum(ROLES), active: z.boolean(), password })
  .partial();

// ---------- Content ----------
const slug = z.string().trim().toLowerCase().max(80).regex(SLUG_RE, 'Use lowercase letters, numbers and dashes');
const imageFields = {
  imageSlot: z.string().trim().max(80).regex(/^[a-z0-9-]*$/, 'Invalid image slot').default(''),
  media: z.union([objectId, z.null()]).default(null),
};

export const serviceSchema = z.object({
  slug: slug.optional(),
  title: z.string().trim().min(2).max(80),
  short: z.string().trim().max(160).default(''),
  description: z.string().trim().max(1200).default(''),
  startingPrice: z.string().trim().max(40).default(''),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  order: z.number().int().min(-1000).max(1000).default(0),
  ...imageFields,
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(40),
  slug: slug.optional(),
  order: z.number().int().min(-1000).max(1000).default(0),
});

export const portfolioSchema = z.object({
  title: z.string().trim().min(2).max(100),
  alt: z.string().trim().max(200).default(''),
  category: objectId,
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  order: z.number().int().min(-1000).max(1000).default(0),
  ...imageFields,
});

export const testimonialSchema = z.object({
  name: z.string().trim().min(2).max(80),
  occasion: z.string().trim().max(80).default(''),
  quote: z.string().trim().min(10).max(800),
  rating: z.number().int().min(1).max(5).optional(),
  published: z.boolean().default(false),
  order: z.number().int().min(-1000).max(1000).default(0),
});

export const settingsSchema = z
  .object({
    businessName: z.string().trim().min(1).max(80),
    tagline: z.string().trim().max(120),
    description: z.string().trim().max(300),
    phoneDisplay: z.string().trim().min(5).max(30),
    phoneTel: z.string().trim().regex(/^\+?\d{8,15}$/, 'Digits only, with optional leading +'),
    whatsappNumber: z.string().trim().regex(/^\d{8,15}$/, 'Digits only, with country code, no +'),
    whatsappMessage: z.string().trim().max(200),
    email: z.union([z.literal(''), z.email().max(120)]),
    address: z.string().trim().max(200),
    hours: z.string().trim().max(100),
    instagramHandle: z.string().trim().max(60),
    instagramUrl: z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(200)]),
    heroHeadline: z.string().trim().min(1).max(80),
    heroSubheadline: z.string().trim().max(240),
    heroEyebrow: z.string().trim().max(60),
    bandHeading: z.string().trim().max(120),
    aboutHeading: z.string().trim().min(1).max(80),
    aboutIntro: z.string().trim().max(400),
    aboutBody: z.string().trim().max(1500),
    ctaHeading: z.string().trim().min(1).max(80),
    pricingNote: z.string().trim().max(240),
    demoContent: z.boolean(),
  })
  .partial();

// ---------- Public forms ----------
const timeOfDay = /^([01]\d|2[0-3]):[0-5]\d$/;
export const appointmentSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  phone,
  email: blankToUndef(z.email().max(120).optional()),
  service: z.string().trim().min(1).max(80),
  eventDate: z.coerce
    .date()
    .refine((d) => d.getTime() > Date.now() - 36 * 3600 * 1000, 'Choose a date in the future')
    .refine((d) => d.getTime() < Date.now() + 5 * 366 * 24 * 3600 * 1000, 'Choose a date within the next 5 years'),
  preferredTime: blankToUndef(z.string().regex(timeOfDay, 'Use a time like 10:30').optional()),
  location: optText(120),
  message: optText(1000),
});

export const inquirySchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name').max(80),
    email: blankToUndef(z.email().max(120).optional()),
    phone: blankToUndef(phone.optional()),
    message: z.string().trim().min(5, 'Please write a short message').max(2000),
  })
  .refine((v) => v.email || v.phone, { message: 'Provide an email or phone number so Monia can reply', path: ['email'] });

export const appointmentUpdateSchema = z
  .object({ status: z.enum(APPOINTMENT_STATUSES), adminNotes: z.string().trim().max(1000), eventDate: z.coerce.date(), preferredTime: z.string().regex(timeOfDay, 'Use a time like 10:30').or(z.literal('')), location: z.string().trim().max(120) })
  .partial();

export const profileSchema = z.object({ name: z.string().trim().min(1).max(80), email: z.email().max(120) }).partial();
export const mediaUpdateSchema = z.object({ alt: z.string().trim().max(200) });
export const calendarQuery = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM') });
export const inquiryUpdateSchema = z.object({ status: z.enum(INQUIRY_STATUSES), adminNotes: z.string().trim().max(1000) }).partial();

// ---------- Queries ----------
const search = z.string().trim().max(60).optional();
const flag = z.enum(['true', 'false']).transform((v) => v === 'true').optional();
export const listQuery = paginationSchema.extend({ q: search, published: flag, featured: flag });
export const portfolioListQuery = listQuery.extend({ category: z.union([objectId, slug]).optional() });
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').optional();
export const appointmentListQuery = paginationSchema.extend({ q: search, status: z.enum(APPOINTMENT_STATUSES).optional(), from: day, to: day });
export const inquiryListQuery = paginationSchema.extend({ q: search, status: z.enum(INQUIRY_STATUSES).optional() });
export const publicPortfolioQuery = paginationSchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(60),
  category: slug.optional(),
  featured: flag,
});
export const mediaListQuery = paginationSchema.extend({ q: search });
export const slotParams = z.object({ slot: z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/, 'Invalid image slot') });

/** Partial schema for PATCH/PUT updates that does NOT re-apply create-time defaults to omitted fields. */
export const forUpdate = <T extends z.ZodObject>(schema: T) =>
  z.object(
    Object.fromEntries(
      Object.entries(schema.shape).map(([k, v]) => {
        const inner = (v as unknown as { def?: { type?: string; innerType?: z.ZodType } }).def;
        const base = inner?.type === 'default' && inner.innerType ? inner.innerType : (v as z.ZodType);
        return [k, base.optional()];
      }),
    ),
  );
