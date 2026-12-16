import { Schema, model } from 'mongoose';

const bookingSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    service: { type: String, required: true },
    eventDate: { type: Date, required: true },
    location: { type: String, trim: true },
    message: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['new', 'contacted', 'confirmed', 'cancelled'], default: 'new' },
  },
  { timestamps: true },
);

export const Booking = model('Booking', bookingSchema);
