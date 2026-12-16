import { Schema, model } from 'mongoose';

/** An owner-uploaded replacement for one image slot (slot = key in the frontend image manifest). */
const siteImageSchema = new Schema(
  {
    slot: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    url: { type: String, required: true },
    alt: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true },
);

export const SiteImage = model('SiteImage', siteImageSchema);
