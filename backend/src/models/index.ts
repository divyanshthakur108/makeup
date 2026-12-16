import { Schema, model, type InferSchemaType } from 'mongoose';

const opts = { timestamps: true } as const;

// ---------- Admin users ----------
export const ROLES = ['admin', 'editor'] as const;
export type Role = (typeof ROLES)[number];

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true, maxlength: 80, default: '' },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'editor' },
    active: { type: Boolean, default: true },
    failedLogins: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    /** Incremented on password change / deactivation so older tokens stop working. */
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: Date,
  },
  opts,
);
userSchema.set('toJSON', {
  transform: (_d, ret: Record<string, unknown>) => {
    delete ret.passwordHash;
    delete ret.failedLogins;
    delete ret.lockUntil;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});
export const User = model('User', userSchema);

// ---------- Media ----------
const mediaSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    originalName: { type: String, trim: true, maxlength: 120, default: '' },
    mime: { type: String, required: true },
    size: { type: Number, required: true },
    width: Number,
    height: Number,
    alt: { type: String, trim: true, maxlength: 200, default: '' },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  opts,
);
export const Media = model('Media', mediaSchema);

/** Owner-uploaded replacement for one built-in demo image (slot = key in the frontend image manifest). */
const siteImageSchema = new Schema(
  {
    slot: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    key: { type: String, required: true },
    url: { type: String, required: true },
    alt: { type: String, trim: true, maxlength: 200 },
  },
  opts,
);
export const SiteImage = model('SiteImage', siteImageSchema);

// ---------- Makeup services ----------
const serviceSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    short: { type: String, trim: true, maxlength: 160, default: '' },
    description: { type: String, trim: true, maxlength: 1200, default: '' },
    startingPrice: { type: String, trim: true, maxlength: 40, default: '' },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    imageSlot: { type: String, trim: true, maxlength: 80, default: '' },
    media: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
  },
  opts,
);
export const Service = model('Service', serviceSchema);

// ---------- Gallery categories ----------
const categorySchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 40 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    order: { type: Number, default: 0 },
  },
  opts,
);
export const GalleryCategory = model('GalleryCategory', categorySchema);

// ---------- Portfolio images ----------
const portfolioSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    alt: { type: String, trim: true, maxlength: 200, default: '' },
    category: { type: Schema.Types.ObjectId, ref: 'GalleryCategory', required: true, index: true },
    imageSlot: { type: String, trim: true, maxlength: 80, default: '' },
    media: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  opts,
);
export const PortfolioItem = model('PortfolioItem', portfolioSchema);

// ---------- Appointment requests ----------
export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
const appointmentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, maxlength: 120 },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    eventDate: { type: Date, required: true, index: true },
    preferredTime: { type: String, trim: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    location: { type: String, trim: true, maxlength: 120 },
    message: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'pending', index: true },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  opts,
);
export const Appointment = model('Appointment', appointmentSchema);

// ---------- Contact inquiries ----------
export const INQUIRY_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
const inquirySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, trim: true, lowercase: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 30 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: INQUIRY_STATUSES, default: 'new', index: true },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  opts,
);
export const Inquiry = model('Inquiry', inquirySchema);

// ---------- Client testimonials ----------
const testimonialSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    occasion: { type: String, trim: true, maxlength: 80, default: '' },
    quote: { type: String, required: true, trim: true, maxlength: 800 },
    rating: { type: Number, min: 1, max: 5 },
    published: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  opts,
);
export const Testimonial = model('Testimonial', testimonialSchema);

// ---------- Website settings (single document) ----------
const settingSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    businessName: { type: String, trim: true, maxlength: 80, default: 'Monia Makeup Artist' },
    tagline: { type: String, trim: true, maxlength: 120, default: 'Beauty, composed.' },
    description: { type: String, trim: true, maxlength: 300, default: 'Bridal and occasion makeup artistry by Monia.' },
    phoneDisplay: { type: String, trim: true, maxlength: 30, default: '+91 97801 76249' },
    phoneTel: { type: String, trim: true, maxlength: 20, default: '+919780176249' },
    whatsappNumber: { type: String, trim: true, maxlength: 20, default: '919780176249' },
    whatsappMessage: { type: String, trim: true, maxlength: 200, default: "Hello Monia, I'd like to enquire about makeup services." },
    email: { type: String, trim: true, lowercase: true, maxlength: 120, default: 'moniathaur285@gmail.com' },
    address: { type: String, trim: true, maxlength: 200, default: '' },
    hours: { type: String, trim: true, maxlength: 100, default: '' },
    instagramHandle: { type: String, trim: true, maxlength: 60, default: '@monia_makeupartist' },
    instagramUrl: { type: String, trim: true, maxlength: 200, default: 'https://www.instagram.com/monia_makeupartist/' },
    heroHeadline: { type: String, trim: true, maxlength: 80, default: 'Beauty, composed.' },
    heroEyebrow: { type: String, trim: true, maxlength: 60, default: 'Monia Makeup Artist' },
    bandHeading: { type: String, trim: true, maxlength: 120, default: 'Makeup that looks like you, only more luminous.' },
    aboutHeading: { type: String, trim: true, maxlength: 80, default: 'Meet Monia' },
    aboutIntro: { type: String, trim: true, maxlength: 400, default: 'Monia is a makeup artist who believes the most beautiful makeup looks like you, only more luminous.' },
    aboutBody: { type: String, trim: true, maxlength: 1500, default: 'Every face, outfit and occasion is different, so every look begins with listening. Monia works to enhance your natural features rather than mask them, so you feel confident and recognisably yourself.' },
    ctaHeading: { type: String, trim: true, maxlength: 80, default: 'Let’s create your look' },
    pricingNote: { type: String, trim: true, maxlength: 240, default: 'Every look is tailored to you. Pricing is personal, so share your plans and receive a quote.' },
    heroSubheadline: { type: String, trim: true, maxlength: 240, default: 'Bridal and occasion makeup, crafted around your features, your outfit and your story.' },
    /** While true, stock photos are labelled as demonstration content. Turn off once real photos are uploaded. */
    demoContent: { type: Boolean, default: true },
  },
  opts,
);
export const Setting = model('Setting', settingSchema);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: unknown };
