import { z } from 'zod';

export const createReviewSchema = z.object({
  bookingId: z.string().uuid(),
  accuracy: z.coerce.number().int().min(1).max(5).optional(),
  communication: z.coerce.number().int().min(1).max(5).optional(),
  cleanliness: z.coerce.number().int().min(1).max(5).optional(),
  location: z.coerce.number().int().min(1).max(5).optional(),
  checkIn: z.coerce.number().int().min(1).max(5).optional(),
  value: z.coerce.number().int().min(1).max(5).optional(),
  overallRating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  comment: z.string().min(10).max(5000),
});

export type CreateReviewDto = z.infer<typeof createReviewSchema>;
