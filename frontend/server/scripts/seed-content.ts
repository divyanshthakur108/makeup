import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { GalleryCategory, PortfolioItem, Service, Setting } from '../models/index.js';
import { SEED_CATEGORIES, SEED_PORTFOLIO, SEED_SERVICES } from '../seed/content.js';

/** Loads the starter services, categories, gallery and settings into EMPTY collections only. Usage: npm run seed:content */
await mongoose.connect(env.MONGODB_URI);

if (!(await Setting.exists({ key: 'site' }))) await Setting.create({ key: 'site' });

if (!(await Service.countDocuments())) {
  await Service.insertMany(SEED_SERVICES.map((s, i) => ({ ...s, order: i })));
  console.log(`Seeded ${SEED_SERVICES.length} services`);
}
if (!(await GalleryCategory.countDocuments())) {
  await GalleryCategory.insertMany(SEED_CATEGORIES.map((c, i) => ({ ...c, order: i })));
  console.log(`Seeded ${SEED_CATEGORIES.length} categories`);
}
if (!(await PortfolioItem.countDocuments())) {
  const cats = Object.fromEntries((await GalleryCategory.find()).map((c) => [c.slug, c._id]));
  await PortfolioItem.insertMany(
    SEED_PORTFOLIO.map(([imageSlot, cat, title, featured], i) => ({ imageSlot, category: cats[cat], title, alt: title, featured, order: i })),
  );
  console.log(`Seeded ${SEED_PORTFOLIO.length} portfolio images`);
}
console.log('Content seed complete');
await mongoose.disconnect();
