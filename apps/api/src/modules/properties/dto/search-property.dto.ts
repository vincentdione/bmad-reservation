import { z } from 'zod';

export const searchPropertySchema = z.object({
  query: z.string().optional(),
  city: z.string().optional(),
  checkIn: z.coerce.date().optional(),
  checkOut: z.coerce.date().optional(),
  guests: z.coerce.number().int().min(1).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  propertyType: z.string().optional(),
  amenities: z.union([z.string(), z.array(z.string().uuid())]).optional(),
  instantBook: z.coerce.boolean().optional(),
  sort: z.enum(['price_asc', 'price_desc', 'rating', 'newest', 'popular']).default('popular'),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export type SearchPropertyDto = z.infer<typeof searchPropertySchema>;
