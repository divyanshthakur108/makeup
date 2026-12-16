import type { Request, Response } from 'express';
import { Booking } from '../models/Booking.js';

export async function createBooking(req: Request, res: Response) {
  const booking = await Booking.create(req.body);
  res.status(201).json({ success: true, data: booking });
}

export async function listBookings(_req: Request, res: Response) {
  const bookings = await Booking.find().sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, data: bookings });
}
