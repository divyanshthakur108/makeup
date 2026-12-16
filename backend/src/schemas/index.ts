import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const bookingSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,15}$/, 'Invalid phone number'),
  service: z.enum(['bridal', 'engagement', 'party', 'reception', 'hd', 'airbrush', 'hairstyling', 'other']),
  eventDate: z.coerce.date(),
  location: z.string().trim().max(120).optional(),
  message: z.string().trim().max(1000).optional(),
});
