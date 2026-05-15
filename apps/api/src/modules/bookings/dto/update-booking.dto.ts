import { z } from 'zod';

export const updateBookingSchema = z.object({
  checkIn: z.coerce.date().optional(),
  checkOut: z.coerce.date().optional(),
  guestsCount: z.coerce.number().int().min(1).max(50).optional(),
  reason: z.string().max(2000).optional(),
});

export type UpdateBookingDto = z.infer<typeof updateBookingSchema>;
