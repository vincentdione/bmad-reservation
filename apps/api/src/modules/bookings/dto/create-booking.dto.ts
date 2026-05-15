import { z } from 'zod';

export const createBookingSchema = z.object({
  propertyId: z.string().uuid(),
  checkIn: z.coerce.date(),
  checkOut: z.coerce.date(),
  guests: z.coerce.number().int().min(1).max(50),
  message: z.string().max(2000).optional(),
});

export type CreateBookingDto = z.infer<typeof createBookingSchema>;
